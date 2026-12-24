#pragma once
#include "spool/events.hpp"
#include "spool/job.hpp"
#include "spool/printer_state.hpp"
#include <nlohmann/json.hpp>
#include <string_view>

using Json = nlohmann::json;

void to_json(Json& json, const Job& job);
void to_json(Json& json, const PrinterState& state);
void to_json(Json& json, const Event& event);

[[nodiscard]] std::string_view topic(const Event& event) noexcept;
