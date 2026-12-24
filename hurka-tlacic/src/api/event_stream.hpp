#pragma once
#include "api/long_requests.hpp"

namespace httplib {
struct Request;
struct Response;
}
class Spool;

void stream_events(const Spool& spool, LongRequests::Slot slot, const httplib::Request& req, httplib::Response& res);
