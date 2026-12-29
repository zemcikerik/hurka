#include "api/json.hpp"
#include "util/text.hpp"
#include <chrono>
#include <format>
#include <string>

namespace {
std::string timestamp(const std::chrono::system_clock::time_point time) {
    return std::format("{:%FT%T}Z", std::chrono::floor<std::chrono::milliseconds>(time));
}
}

void to_json(Json& json, const Job& job) {
    json = {{"id", job.id},
            {"printer", job.printer},
            {"kind", job.kind},
            {"status", name(job.status)},
            {"created_at", job.created_at},
            {"error", job.error},
            {"idempotency_key", job.idempotency_key}};
}

static void to_json(Json& json, const CodePage& page) {
    json = {{"name", page.name},
            {"number", page.number},
            {"description", page.description},
            {"characters", to_utf8(page.characters)}};
}

void to_json(Json& json, const PrinterState& state) {
    const auto& printer = *state.printer;
    json = {{"id", printer.id},
            {"device", printer.device.name},
            {"initialize", printer.initialize},
            {"feed_lines", printer.feed_lines},
            {"characters_per_line", printer.characters_per_line},
            {"dots_per_line", printer.dots_per_line},
            {"cash_drawer", printer.cash_drawer},
            {"cancel_kanji", printer.cancel_kanji},
            {"code_page", printer.code_page},
            {"code_pages", printer.code_pages},
            {"status", name(state.status)},
            {"error", state.error},
            {"paused", state.paused},
            {"queued", state.queued}};
}

void to_json(Json& json, const Event& event) {
    json = {{"id", std::to_string(event.id)},
            {"type", event.type},
            {"time", timestamp(event.time)}};
    std::visit([&](const auto& subject) { json[topic(event)] = subject; }, event.subject);
}

std::string_view topic(const Event& event) noexcept {
    return std::holds_alternative<Job>(event.subject) ? "job" : "printer";
}
