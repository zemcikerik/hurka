#include "spool/job.hpp"
#include <algorithm>
#include <array>
#include <stdexcept>

namespace {
constexpr std::array<std::string_view, 5> names{"queued", "printing", "completed", "failed", "cancelled"};
}

std::string_view name(const JobStatus status) {
    return names.at(static_cast<std::size_t>(status));
}

JobStatus parse_job_status(const std::string_view name) {
    const auto found = std::ranges::find(names, name);

    if (found == names.end()) {
        throw std::runtime_error("Unknown job status: " + std::string(name));
    }

    return static_cast<JobStatus>(found - names.begin());
}
