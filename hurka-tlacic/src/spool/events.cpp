#include "spool/events.hpp"
#include <cstddef>
#include <utility>

namespace {
constexpr std::size_t capacity = 1024;

std::uint64_t boot_micros() noexcept {
    const auto now = std::chrono::system_clock::now().time_since_epoch();
    return std::chrono::duration_cast<std::chrono::microseconds>(now).count();
}
}

EventBus::EventBus() : next(boot_micros()) {}

void EventBus::publish(std::string type, Event::Subject subject) {
    {
        const std::lock_guard lock(mutex);
        recent.push_back({next, std::move(type), std::chrono::system_clock::now(), std::move(subject)});
        ++next;
        if (recent.size() > capacity) {
            recent.pop_front();
        }
    }
    changed.notify_all();
}

std::uint64_t EventBus::last() const {
    const std::lock_guard lock(mutex);
    return next - 1;
}

bool EventBus::wait_for_change(const std::uint64_t after,
                               const std::chrono::steady_clock::time_point deadline) const {
    std::unique_lock lock(mutex);
    return changed.wait_until(lock, deadline, [&] { return closed || after != next - 1; }) && !closed;
}

EventBus::Batch EventBus::wait(const std::uint64_t after,
                               const std::chrono::milliseconds timeout) const {
    std::unique_lock lock(mutex);
    changed.wait_for(lock, timeout, [&] { return closed || after != next - 1; });

    const auto latest = next - 1;
    Batch batch;
    batch.cursor = latest;
    batch.closed = closed;

    if (after == latest) {
        return batch;
    }

    const auto oldest = recent.empty() ? next : recent.front().id;
    auto from = recent.begin();

    if (after > latest || after + 1 < oldest) {
        batch.gap = true;
    } else {
        from += static_cast<std::ptrdiff_t>(after + 1 - oldest);
    }

    batch.events.assign(from, recent.end());
    return batch;
}

void EventBus::close() {
    {
        const std::lock_guard lock(mutex);
        closed = true;
    }
    changed.notify_all();
}
