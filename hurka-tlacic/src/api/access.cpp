#include "api/access.hpp"
#include "api/http_server.hpp"
#include "api/login.hpp"
#include "util/text.hpp"
#include <arpa/inet.h>
#include <httplib.h>
#include <netinet/in.h>
#include <algorithm>
#include <memory>
#include <string>
#include <utility>
#include <vector>

namespace {
using httplib::Request;
using httplib::Response;

bool contains(const std::vector<std::string>& values, const std::string& value) {
    return std::ranges::find(values, value) != values.end();
}

bool is_allowed_host(const Request& req, const Access& access) {
    const auto header = req.get_header_value("Host");
    if (header.starts_with('[')) {
        return true;
    }

    const auto host = lowercase(header.substr(0, header.find(':')));
    in_addr address{};

    return host.find('.') == std::string::npos
        || inet_pton(AF_INET, host.c_str(), &address) == 1
        || contains(access.allowed_hosts, host);
}

bool is_allowed_origin(const Request& req, const Access& access) {
    return req.get_header_value_count("Origin") == 1
        && contains(access.allowed_origins, lowercase(req.get_header_value("Origin")));
}

bool is_preflight(const Request& req) {
    return req.method == "OPTIONS" && req.has_header("Origin") && req.has_header("Access-Control-Request-Method");
}

bool answer_early(const Request& req, Response& res, const Access& access, Login& login) {
    if (!is_allowed_host(req, access)) {
        reply_error(res, 421, "Host name not allowed. Add it to allowed_hosts in the configuration file.");
        return true;
    }

    if (is_preflight(req)) {
        if (is_allowed_origin(req, access)) {
            res.status = 204;
        } else {
            reply_error(res, 403, "Origin not allowed. Add it to allowed_origins in the configuration file.");
        }
        return true;
    }

    if (access.requires_login() && !login.accepts(req)) {
        if (!access.users.empty()) {
            res.set_header("WWW-Authenticate", "Basic realm=\"Hurka\", charset=\"UTF-8\"");
        }
        if (!access.tokens_sha256.empty()) {
            res.set_header("WWW-Authenticate", "Bearer realm=\"Hurka\"");
        }
        reply_error(res, 401, "Login required");
        return true;
    }

    return false;
}

void add_cors_headers(const Request& req, Response& res, const Access& access) {
    if (access.allowed_origins.empty()) {
        return;
    }

    res.set_header("Vary", "Origin");
    if (!is_allowed_origin(req, access)) {
        return;
    }

    res.set_header("Access-Control-Allow-Origin", req.get_header_value("Origin"));
    res.set_header("Access-Control-Expose-Headers", "Location, Idempotent-Replayed, Retry-After");

    if (is_preflight(req)) {
        res.set_header("Access-Control-Allow-Methods", "GET, POST, DELETE");
        res.set_header("Access-Control-Allow-Headers", "Authorization, Content-Type, Idempotency-Key, Last-Event-ID");
        res.set_header("Access-Control-Max-Age", "3600");
    }
}
}

void configure_access(httplib::Server& server, Access access) {
    const auto login = std::make_shared<Login>(access.users, access.tokens_sha256);
    const auto rules = std::make_shared<const Access>(std::move(access));

    server.set_pre_routing_handler([rules, login](const Request& req, Response& res) {
        using enum httplib::Server::HandlerResponse;
        return answer_early(req, res, *rules, *login) ? Handled : Unhandled;
    });

    server.set_post_routing_handler([rules](const Request& req, Response& res) {
        add_cors_headers(req, res, *rules);
    });
}
