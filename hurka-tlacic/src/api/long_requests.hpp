#pragma once
#include "api/http_server.hpp"
#include <memory>
#include <semaphore>

class LongRequests {
    static constexpr int max_requests = 16;
    static_assert(max_requests < server_threads);
    std::counting_semaphore<max_requests> free{max_requests};
public:
    using Slot = std::shared_ptr<void>;
    [[nodiscard]] Slot acquire(httplib::Response& res);
};
