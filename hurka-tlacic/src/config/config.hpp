#pragma once
#include "printing/printer.hpp"
#include <string>
#include <vector>

struct Config {
    std::vector<Printer> printers;
    int port;
};

[[nodiscard]] Config load_config(const std::string& path);
