#pragma once
#include "spool/events.hpp"
#include "spool/job.hpp"
#include <SQLiteCpp/Database.h>
#include <optional>
#include <string>
#include <vector>

class JobStore {
    SQLite::Database db;
    EventBus& events;

    void publish(const Job& job);
    [[nodiscard]] Job read(const std::string& id) const;
    void save_ending(const std::string& printer, const std::string& ending);

    [[nodiscard]] std::optional<Submission> earlier_submission(const JobRequest& request) const;
    void prune_history();
    [[nodiscard]] Job insert(const std::string& printer, const JobRequest& request);
public:
    struct Claim {
        std::string id, printer, bytes;
        std::string ending;
    };

    explicit JobStore(EventBus& events);
    [[nodiscard]] long long queued(const std::string& printer) const;
    [[nodiscard]] Submission enqueue(const std::string& printer, const JobRequest& request);
    [[nodiscard]] std::optional<Job> get(const std::string& id) const;
    [[nodiscard]] std::optional<Job> cancel(const std::string& id);
    [[nodiscard]] std::vector<Job> recent() const;
    [[nodiscard]] std::optional<Claim> claim(const std::string& printer);
    void finish(const std::string& id, JobStatus status, const std::string& error, const std::string& ending);
    [[nodiscard]] std::optional<Claim> interrupted() const;
    void reject_drawer_jobs(const std::string& printer);
    [[nodiscard]] bool paused(const std::string& printer) const;
    void set_paused(const std::string& printer, bool paused);
};
