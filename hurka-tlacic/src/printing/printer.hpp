#pragma once
#include "printing/device.hpp"
#include <string>

inline constexpr char printer_id_pattern[] = "[a-z][a-z0-9_-]{0,31}";

struct Printer {
    std::string id;
    Device device;
    int feed_lines;
    int characters_per_line;
    int dots_per_line;
    bool initialize;
    bool cash_drawer;
};
