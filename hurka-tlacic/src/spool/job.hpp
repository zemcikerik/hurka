#pragma once
#include <optional>
#include <string>
#include <string_view>

enum class JobStatus { queued, printing, completed, failed, cancelled };

[[nodiscard]] std::string_view name(JobStatus status);
[[nodiscard]] JobStatus parse_job_status(std::string_view name);

struct Job {
    std::string id, printer;
    std::string kind;
    JobStatus status;
    std::string created_at;
    std::string error;
    std::optional<std::string> idempotency_key;

    [[nodiscard]] bool is_finished() const noexcept {
        return status != JobStatus::queued && status != JobStatus::printing;
    }
};

struct JobRequest {
    std::string kind;
    std::string bytes;
    std::string idempotency_key;
    std::string fingerprint;
};

struct Submission {
    enum class Outcome { created, replayed, conflict, full } outcome;
    std::optional<Job> job;
};
