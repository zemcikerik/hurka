#pragma once
#include "spool/job.hpp"
#include "spool/printer_state.hpp"
#include <chrono>
#include <condition_variable>
#include <cstdint>
#include <deque>
#include <mutex>
#include <string>
#include <variant>
#include <vector>

struct Event {
    using Subject = std::variant<Job, PrinterState>;

    std::uint64_t id;
    std::string type;
    std::chrono::system_clock::time_point time;
    Subject subject;
};

class EventBus {
    mutable std::mutex mutex;
    mutable std::condition_variable changed;
    std::deque<Event> recent;
    std::uint64_t next;
    bool closed = false;
public:
    EventBus();
    void publish(std::string type, Event::Subject subject);
    [[nodiscard]] std::uint64_t last() const;

    [[nodiscard]] bool wait_for_change(std::uint64_t after, std::chrono::steady_clock::time_point deadline) const;

    struct Batch {
        std::vector<Event> events;
        std::uint64_t cursor;
        bool gap = false;
        bool closed = false;
    };

    [[nodiscard]] Batch wait(std::uint64_t after, std::chrono::milliseconds timeout) const;
    void close();
};
