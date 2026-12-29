#pragma once
#include "printing/output.hpp"
#include "spool/events.hpp"
#include "spool/job.hpp"
#include "spool/job_store.hpp"
#include "spool/printer_state.hpp"
#include <atomic>
#include <chrono>
#include <condition_variable>
#include <cstdint>
#include <map>
#include <memory>
#include <mutex>
#include <optional>
#include <string>
#include <string_view>
#include <thread>
#include <vector>

class Spool {
public:
    struct Snapshot {
        std::vector<PrinterState> printers;
        std::uint64_t last_event;
    };

    EventBus events;
    const std::vector<Printer> printers;

    explicit Spool(std::vector<Printer> config);
    ~Spool();
    void stop();

    [[nodiscard]] Submission enqueue(const Printer& printer, const JobRequest& request);
    [[nodiscard]] std::optional<Job> get(const std::string& id,
                                         std::chrono::seconds wait = {}) const;
    [[nodiscard]] std::optional<Job> cancel(const std::string& id);
    [[nodiscard]] std::vector<Job> recent() const;
    [[nodiscard]] Snapshot snapshot() const;
    [[nodiscard]] PrinterState state(const Printer& printer) const;
    PrinterState set_paused(const Printer& printer, bool paused);

private:
    struct Outcome {
        std::string id;
        JobStatus status;
        std::string error;
        std::string ending;
    };

    struct Sent {
        std::size_t bytes = 0;
        std::string error;
    };

    struct Activity {
        std::atomic<bool> writing{false}, done{false}, cancelled{false};
        std::atomic<std::chrono::steady_clock::time_point> progress{};
    };

    struct Worker {
        const Printer* printer = nullptr; // in printers
        PrinterStatus status = PrinterStatus::checking;
        std::string error;
        bool paused = false;
        Activity activity;
        std::jthread thread;
    };

    JobStore store{events};
    mutable std::timed_mutex mutex;
    std::condition_variable_any wake;
    std::map<std::string, Worker> workers;
    std::jthread watchdog;
    std::once_flag stopped;

    [[nodiscard]] std::unique_lock<std::timed_mutex> lock_for_request() const;
    void recover_interrupted();
    void run(std::stop_token stop, Worker& worker);
    [[nodiscard]] std::unique_ptr<Output> probe(std::stop_token stop, Worker& worker);
    [[nodiscard]] std::optional<Outcome> try_print(std::stop_token stop, Worker& worker, std::unique_ptr<Output>& output);
    [[nodiscard]] static Sent send(Output& output, std::string_view bytes, Activity& activity, bool cancellable);
    [[nodiscard]] static Outcome print(Output& output, JobStore::Claim job, Worker& worker);
    void watch(std::stop_token stop);
    [[nodiscard]] bool interrupt_stuck_writes(std::chrono::steady_clock::time_point deadline) noexcept;

    void sleep_for(std::unique_lock<std::timed_mutex>& lock, std::stop_token stop, std::chrono::milliseconds duration);
    [[nodiscard]] PrinterState read_state(const Worker& worker) const;
    void set_status(Worker& worker, PrinterStatus status, const std::string& error = "");
};
