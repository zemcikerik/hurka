#include "api/long_requests.hpp"
#include <httplib.h>

LongRequests::Slot LongRequests::acquire(httplib::Response& res) {
    if (!free.try_acquire()) {
        res.set_header("Retry-After", "5");
        throw RequestError(503, "Too many event streams and job waits. Retry shortly.");
    }
    return Slot(this, [](LongRequests* const requests) { requests->free.release(); });
}
