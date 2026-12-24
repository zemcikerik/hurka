#include "spool/printer_state.hpp"
#include <array>

std::string_view name(const PrinterStatus status) {
    static constexpr std::array<std::string_view, 6> names{"checking", "ready",   "offline",
                                                           "printing", "stalled", "error"};

    return names.at(static_cast<std::size_t>(status));
}
