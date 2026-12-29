#include "api/requests.hpp"
#include "api/http_server.hpp"
#include "api/json.hpp"
#include "printing/encoding.hpp"
#include "util/text.hpp"
#include <httplib.h>
#include <picosha2.h>
#include <algorithm>
#include <cctype>
#include <charconv>
#include <initializer_list>
#include <set>
#include <string_view>
#include <utility>

using httplib::Request;

namespace {
constexpr std::size_t max_control_body = 64 * 1024;
constexpr std::size_t max_key = 255;

struct IntField {
    const char* name;
    int fallback, min, max;
};

constexpr IntField feed_lines{"lines", 3, 1, 50};
constexpr IntField drawer_pin{"pin", 2, 2, 5};
constexpr IntField drawer_pulse{"pulse_ms", 100, 2, 510};

std::string media_type(const Request& req) {
    const auto type = req.get_header_value("Content-Type");
    return lowercase(std::string(trim(std::string_view(type).substr(0, type.find(';')))));
}

JobRequest make_job(const Printer& printer, const std::string& key, std::string kind, std::string bytes, const std::string_view content) {
    if (key.empty()) {
        return {std::move(kind), std::move(bytes), {}, {}};
    }

    std::string request = printer.id + '\0' + kind + '\0';
    request += content;
    return {std::move(kind), std::move(bytes), key, picosha2::hash256_hex_string(request)};
}

std::string idempotency_key(const Request& req) {
    const auto count = req.get_header_value_count("Idempotency-Key");

    if (count == 0) {
        return "";
    }

    auto key = req.get_header_value("Idempotency-Key");
    const auto visible = [](const unsigned char ch) { return ch > 32 && ch < 127; };

    if (count > 1 || key.empty() || key.size() > max_key || !std::ranges::all_of(key, visible)) {
        throw RequestError(400, "Idempotency-Key must be 1-" + std::to_string(max_key) +
                                " visible ASCII characters");
    }

    return key;
}

struct TextRequest {
    std::string text;
    std::optional<std::string> code_page;
};

TextRequest parse_text(const Request& req) {
    const auto reject = [] {
        throw RequestError(400, "Expected a JSON object with a text string and an optional code_page string");
    };

    std::set<std::string> unused{"text", "code_page"};

    const auto check = [&](const int depth, const Json::parse_event_t event, const Json& parsed) {
        using enum Json::parse_event_t;
        if (event == array_start || (event == object_start && depth > 0) ||
            (event == key && unused.erase(parsed.get<std::string>()) == 0)) {
            reject();
        }

        return true;
    };

    auto body = Json::parse(req.body, check, false);
    const auto is_string = [&](const char* const name) { return body.contains(name) && body[name].is_string(); };
    if (!body.is_object() || !is_string("text") || (body.contains("code_page") && !is_string("code_page"))) {
        reject();
    }

    TextRequest request{std::move(body["text"].get_ref<std::string&>()), {}};
    if (body.contains("code_page")) {
        request.code_page = std::move(body["code_page"].get_ref<std::string&>());
    }
    return request;
}

Json control_body(const Request& req, const std::initializer_list<std::string_view> fields) {
    if (media_type(req) != "application/json") {
        throw RequestError(415, "Expected application/json");
    }

    if (req.body.size() > max_control_body) {
        throw RequestError(413, "JSON body exceeds " + std::to_string(max_control_body / 1024) +
                                " KiB");
    }

    std::set<std::string> names;
    const auto check = [&](int, const Json::parse_event_t event, const Json& parsed) {
        if (event == Json::parse_event_t::key && !names.insert(parsed.get<std::string>()).second) {
            throw RequestError(400, "Duplicate field: " + parsed.get<std::string>());
        }
        return true;
    };

    const auto blank = [](const unsigned char ch) { return std::isspace(ch); };
    auto body = std::ranges::all_of(req.body, blank)
        ? Json::object()
        : Json::parse(req.body, check, false);

    if (!body.is_object()) {
        throw RequestError(400, "Expected a JSON object");
    }

    for (const auto& [name, value] : body.items()) {
        if (std::ranges::find(fields, name) == fields.end() || !value.is_number_integer()) {
            throw RequestError(400, "Unexpected field or non-integer value: " + name);
        }
    }

    return body;
}

int read_field(const Json& body, const IntField& field) {
    if (!body.contains(field.name)) {
        return field.fallback;
    }

    const auto& value = body.at(field.name);

    if (value < field.min || value > field.max) {
        throw RequestError(400, std::string(field.name) + " must be between " +
                                std::to_string(field.min) + " and " + std::to_string(field.max));
    }

    return value.get<int>();
}
}

std::optional<std::uint64_t> parse_decimal(const std::string_view text) noexcept {
    if (text.size() > 19) {
        return std::nullopt;
    }

    std::uint64_t value = 0;
    const auto end = text.data() + text.size();
    const auto [ptr, error] = std::from_chars(text.data(), end, value);

    if (error != std::errc{} || ptr != end) {
        return std::nullopt;
    }

    return value;
}

JobRequest print_job(const Printer& printer, const Request& req) {
    const auto key = idempotency_key(req);
    const auto type = media_type(req);

    if (type == "application/octet-stream") {
        if (req.body.empty()) {
            throw RequestError(400, "Empty raw job");
        }
        return make_job(printer, key, "raw", req.body, req.body);
    }

    if (type != "application/json") {
        throw RequestError(415, "Expected application/json or application/octet-stream");
    }

    const auto [text, code_page] = parse_text(req);
    const auto content = code_page ? text + '\0' + *code_page : text;

    try {
        return make_job(printer, key, "text", receipt_bytes(printer, code_page.value_or(printer.code_page), text), content);
    } catch (const std::invalid_argument& e) {
        throw RequestError(400, e.what());
    }
}

JobRequest feed_job(const Printer& printer, const Request& req) {
    const auto key = idempotency_key(req);
    const auto body = control_body(req, {feed_lines.name});
    const auto lines = read_field(body, feed_lines);
    return make_job(printer, key, "feed", feed_bytes(lines), "lines=" + std::to_string(lines));
}

JobRequest drawer_job(const Printer& printer, const Request& req) {
    const auto key = idempotency_key(req);

    if (!printer.cash_drawer) {
        throw RequestError(409, "No cash drawer configured. Set cash_drawer: true for this printer.");
    }

    const auto body = control_body(req, {drawer_pin.name, drawer_pulse.name});
    const auto pin = read_field(body, drawer_pin);

    if (pin != 2 && pin != 5) {
        throw RequestError(400, "pin must be 2 or 5");
    }

    const auto pulse = read_field(body, drawer_pulse);
    return make_job(printer, key, "drawer", drawer_bytes(pin, pulse),
                    "pin=" + std::to_string(pin) + ";pulse_ms=" + std::to_string(pulse));
}

void validate_empty_control(const Request& req) {
    control_body(req, {});
}
