#include "api/http_server.hpp"
#include "util/busy_error.hpp"
#include <httplib.h>
#include <netinet/in.h>
#include <netinet/tcp.h>
#include <iostream>

namespace {
using httplib::Request;
using httplib::Response;

constexpr std::size_t max_body = 64 * 1024 * 1024;
constexpr std::size_t max_queued_requests = 64;

void reply_error(Response& res, const int status, const std::string& message) {
    reply(res, {{"error", message}}, status);
}

void set_socket_options(const socket_t sock) noexcept {
    constexpr int yes = 1;
    setsockopt(sock, SOL_SOCKET, SO_REUSEADDR, &yes, sizeof yes);
    setsockopt(sock, IPPROTO_TCP, TCP_NODELAY, &yes, sizeof yes);
}

void reply_exception(const Request&, Response& res, const std::exception_ptr exception) {
    try {
        std::rethrow_exception(exception);
    } catch (const RequestError& e) {
        return reply_error(res, e.status, e.what());
    } catch (const BusyError& e) {
        std::cerr << "Request timed out: " << e.what() << '\n';
        res.set_header("Retry-After", "1");
        return reply_error(res, 503, "Spool busy. Retry shortly.");
    } catch (const std::exception& e) {
        std::cerr << e.what() << '\n';
    } catch (...) {
        std::cerr << "Unknown exception\n";
    }

    reply_error(res, 500, "Internal server error");
}
}

void reply(Response& res, const Json& value, const int status) {
    res.status = status;
    res.set_content(value.dump(), "application/json");
}

void configure_http(httplib::Server& server) {
    server.set_socket_options(set_socket_options);
    server.new_task_queue = [] {
        return new httplib::ThreadPool(server_threads, server_threads, max_queued_requests);
    };
    server.set_payload_max_length(max_body);
    server.set_default_headers({
        {"Cache-Control", "no-store"},
        {"X-Content-Type-Options", "nosniff"},
        {"Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'"},
    });
    server.set_exception_handler(reply_exception);
    server.set_error_handler([](const Request&, Response& res) {
        if (res.body.empty()) {
            reply_error(res, res.status, httplib::status_message(res.status));
        }
    });
}
