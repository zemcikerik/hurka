#pragma once
#include "printing/printer.hpp"
#include <optional>
#include <string>
#include <string_view>

enum class PrinterStatus { checking, ready, offline, printing, stalled, error };
[[nodiscard]] std::string_view name(PrinterStatus status);

struct PrinterState {
    const Printer* printer; // owned by the spool
    PrinterStatus status;
    std::string error;
    bool paused;
    std::optional<long long> queued;
};
