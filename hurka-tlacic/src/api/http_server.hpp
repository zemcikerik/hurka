#pragma once
#include "api/json.hpp"
#include <cstddef>
#include <stdexcept>
#include <string>

namespace httplib {
class Server;
struct Response;
}

inline constexpr std::size_t server_threads = 32;

struct RequestError : std::runtime_error {
    int status;
    RequestError(const int status, const std::string& message)
        : std::runtime_error(message), status(status) {}
};

void reply(httplib::Response& res, const Json& value, int status = 200);
void configure_http(httplib::Server& server);
