#pragma once
#include "printing/code_pages.hpp"
#include "printing/device.hpp"
#include <string>
#include <vector>

inline constexpr char printer_id_pattern[] = "[a-z][a-z0-9_-]{0,31}";

struct Printer {
    std::string id;
    Device device;
    int feed_lines;
    int characters_per_line;
    int dots_per_line;
    bool initialize;
    bool cash_drawer;
    bool cancel_kanji;
    std::string code_page;
    std::vector<CodePage> code_pages;
};
