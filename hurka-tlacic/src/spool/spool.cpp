#include "spool/spool.hpp"
#include "printing/encoding.hpp"
#include "printing/interrupt.hpp"
#include "util/busy_error.hpp"
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <system_error>
#include <utility>

namespace {
using namespace std::chrono_literals;
using Clock = std::chrono::steady_clock;

constexpr auto request_timeout = 5000ms;
constexpr auto retry_delay = 2000ms;
constexpr auto max_backoff = 60000ms;
constexpr auto stall_after = 5000ms;
constexpr auto abort_after = 2000ms;
constexpr auto shutdown_limit = 7000ms;
constexpr auto stop_poll_interval = 100ms;
constexpr auto watch_interval = 250ms;

void close_unless_reusable(std::unique_ptr<Output>& output) noexcept {
    if (output && !output->reusable()) {
        output.reset();
    }
}
}

Spool::Spool(std::vector<Printer> config) : printers(std::move(config)) {
    install_interrupt_handler();
    recover_interrupted();

    for (const auto& printer : printers) {
        if (!printer.cash_drawer) {
            store.reject_drawer_jobs(printer.id);
        }

        auto& worker = workers[printer.id];
        worker.printer = &printer;
        worker.paused = store.paused(printer.id);
    }

    for (auto& [id, worker] : workers) {
        worker.thread = std::jthread([this, &worker](const std::stop_token token) {
            run(token, worker);
            worker.activity.done = true;
        });
    }

    watchdog = std::jthread([this](const std::stop_token token) { watch(token); });
}

void Spool::recover_interrupted() {
    while (const auto job = store.interrupted()) {
        const auto printer = std::ranges::find(printers, job->printer, &Printer::id);
        const int feed_lines = printer != printers.end() ? printer->feed_lines : 0;

        store.finish(job->id, JobStatus::failed, "Interrupted during printing. Check output before retrying.",
                     interrupted_ending_bytes(feed_lines, job->bytes, padding_size(job->ending)));
    }
}

Spool::~Spool() {
    stop();
}

void Spool::stop() {
    std::call_once(stopped, [this] {
        for (auto& [id, worker] : workers) {
            worker.thread.request_stop();
        }
        watchdog.request_stop();

        const auto deadline = Clock::now() + shutdown_limit;
        while (interrupt_stuck_writes(deadline)) {
            std::this_thread::sleep_for(stop_poll_interval);
        }

        for (auto& [id, worker] : workers) {
            worker.thread.join();
        }
        watchdog.join();
    });
}

bool Spool::interrupt_stuck_writes(const Clock::time_point deadline) noexcept {
    bool running = false;
    const auto now = Clock::now();

    for (auto& [id, worker] : workers) {
        const auto& activity = worker.activity;
        if (activity.done) {
            continue;
        }

        running = true;

        if (!activity.writing) {
            continue;
        }

        const bool stuck = now - activity.progress.load() > abort_after;

        if (stuck || now > deadline) {
            interrupt(worker.thread);
        }
    }

    return running;
}

std::unique_lock<std::timed_mutex> Spool::lock_for_request() const {
    std::unique_lock lock(mutex, request_timeout);
    if (!lock) {
        throw BusyError("Spool lock busy");
    }
    return lock;
}

Submission Spool::enqueue(const Printer& printer, const JobRequest& request) {
    const auto lock = lock_for_request();
    auto result = store.enqueue(printer.id, request);
    if (result.outcome == Submission::Outcome::created) {
        wake.notify_all();
    }
    return result;
}

std::optional<Job> Spool::get(const std::string& id, const std::chrono::seconds wait) const {
    const auto deadline = Clock::now() + wait;

    while (true) {
        auto lock = lock_for_request();

        auto job = store.get(id);
        if (!job || job->is_finished() || Clock::now() >= deadline) {
            return job;
        }

        const auto cursor = events.last();
        lock.unlock();

        if (!events.wait_for_change(cursor, deadline)) {
            return job;
        }
    }
}

std::optional<Job> Spool::cancel(const std::string& id) {
    const auto lock = lock_for_request();
    auto job = store.cancel(id);
    if (job && job->status == JobStatus::printing) {
        workers.at(job->printer).activity.cancelled = true;
    }
    return job;
}

std::vector<Job> Spool::recent() const {
    const auto lock = lock_for_request();
    return store.recent();
}

Spool::Snapshot Spool::snapshot() const {
    const auto lock = lock_for_request();
    Snapshot result;
    for (const auto& printer : printers) {
        result.printers.push_back(read_state(workers.at(printer.id)));
    }
    result.last_event = events.last();
    return result;
}

PrinterState Spool::state(const Printer& printer) const {
    const auto lock = lock_for_request();
    return read_state(workers.at(printer.id));
}

PrinterState Spool::set_paused(const Printer& printer, const bool paused) {
    const auto lock = lock_for_request();
    store.set_paused(printer.id, paused);

    auto& worker = workers.at(printer.id);
    if (worker.paused != paused) {
        worker.paused = paused;
        events.publish(paused ? "printer.paused" : "printer.resumed", read_state(worker));
        wake.notify_all();
    }

    return read_state(worker);
}

void Spool::sleep_for(std::unique_lock<std::timed_mutex>& lock, const std::stop_token stop,
                      const std::chrono::milliseconds duration) {
    wake.wait_for(lock, stop, duration, [] { return false; });
}

PrinterState Spool::read_state(const Worker& worker) const {
    PrinterState state{worker.printer, worker.status, worker.error, worker.paused, {}};

    try {
        state.queued = store.queued(worker.printer->id);
    } catch (const std::runtime_error&) {
    }

    return state;
}

void Spool::set_status(Worker& worker, const PrinterStatus status, const std::string& error) {
    if (worker.status == status && worker.error == error) {
        return;
    }

    worker.status = status;
    worker.error = error;
    events.publish("printer." + std::string(name(status)), read_state(worker));
}

void Spool::watch(const std::stop_token stop) {
    std::unique_lock lock(mutex);
    while (!stop.stop_requested()) {
        const auto now = Clock::now();
        for (auto& [id, worker] : workers) {
            if (!worker.activity.writing) {
                continue;
            }

            const bool stalled = now - worker.activity.progress.load() > stall_after;
            if (stalled && worker.status == PrinterStatus::printing) {
                set_status(worker, PrinterStatus::stalled, "Device is not accepting data. Check paper, cover and connection.");
            } else if (!stalled && worker.status == PrinterStatus::stalled) {
                set_status(worker, PrinterStatus::printing);
            }

            if (stalled && worker.activity.cancelled) {
                interrupt(worker.thread);
            }
        }
        sleep_for(lock, stop, watch_interval);
    }
}

Spool::Sent Spool::send(Output& output, const std::string_view bytes, Activity& activity,
                        const bool cancellable) {
    Sent sent;
    activity.progress = Clock::now();
    activity.writing = true;

    try {
        output.send(bytes, [&](const std::size_t written) {
            sent.bytes += written;
            activity.progress = Clock::now();
            return !(cancellable && activity.cancelled);
        });
    } catch (const std::system_error& e) {
        sent.error = e.what();
    }

    activity.writing = false;
    return sent;
}

Spool::Outcome Spool::print(Output& output, JobStore::Claim job, Worker& worker) {
    const auto bytes = std::move(job.bytes.insert(0, job.ending));
    const auto sent = send(output, bytes, worker.activity, true);

    if (sent.bytes == bytes.size()) {
        return {job.id, JobStatus::completed, {}, {}};
    }

    auto ending = ending_bytes(worker.printer->feed_lines, bytes, sent.bytes,
                               sent.error.empty() ? 0 : output.uncertain_bytes(), padding_size(job.ending));
    if (!worker.activity.cancelled) {
        return {job.id, JobStatus::failed, sent.error, std::move(ending)};
    }

    if (sent.error.empty()) {
        ending.erase(0, send(output, ending, worker.activity, false).bytes);
    }
    return {job.id, JobStatus::cancelled, {}, std::move(ending)};
}

std::unique_ptr<Output> Spool::probe(const std::stop_token stop, Worker& worker) {
    try {
        return open_output(*worker.printer);
    } catch (const std::system_error& e) {
        std::unique_lock lock(mutex);
        set_status(worker, PrinterStatus::offline, e.what());
        sleep_for(lock, stop, retry_delay);
        return nullptr;
    }
}

std::optional<Spool::Outcome> Spool::try_print(const std::stop_token stop, Worker& worker,
                                               std::unique_ptr<Output>& output) {
    close_unless_reusable(output);
    if (!output) {
        output = probe(stop, worker);
    }

    if (!output) {
        return std::nullopt;
    }

    const auto& id = worker.printer->id;
    std::optional<JobStore::Claim> job;

    {
        const std::lock_guard lock(mutex);

        if (stop.stop_requested()) {
            return std::nullopt;
        }
        if (!worker.paused) {
            worker.activity.cancelled = false;
            job = store.claim(id);
        }

        set_status(worker, job ? PrinterStatus::printing : PrinterStatus::ready);
    }

    if (job) {
        auto outcome = print(*output, *std::move(job), worker);

        if (outcome.status != JobStatus::completed) {
            close_unless_reusable(output);
        }

        return outcome;
    }

    close_unless_reusable(output);
    std::unique_lock lock(mutex);
    wake.wait_for(lock, stop, retry_delay, [&] { return !worker.paused && store.queued(id) > 0; });

    return std::nullopt;
}

void Spool::run(const std::stop_token stop, Worker& worker) {
    auto backoff = retry_delay;
    std::optional<Outcome> pending;
    std::unique_ptr<Output> output;

    while (!stop.stop_requested()) {
        try {
            if (!pending) {
                pending = try_print(stop, worker, output);
            }
            if (!pending) {
                continue;
            }

            std::unique_lock lock(mutex);
            store.finish(pending->id, pending->status, pending->error, pending->ending);
            const auto [id, status, error, ending] = *std::exchange(pending, std::nullopt);

            if (status != JobStatus::failed) {
                backoff = retry_delay;
                continue;
            }

            set_status(worker, PrinterStatus::error, error);
            sleep_for(lock, stop, backoff);
            backoff = std::min(backoff * 2, max_backoff);
        } catch (const std::exception& e) {
            std::cerr << worker.printer->id << ": " << e.what() << '\n';
            std::unique_lock lock(mutex);
            set_status(worker, PrinterStatus::error, "Spool database error. Retrying, check server logs.");
            sleep_for(lock, stop, retry_delay);
        }
    }
}
