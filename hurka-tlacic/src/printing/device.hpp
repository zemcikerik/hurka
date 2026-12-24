#pragma once
#include <string>

enum class Transport {
    usblp,
    capture,
};

struct Device {
    Transport transport;
    std::string name;
    std::string path;

    [[nodiscard]] bool is_physical() const noexcept { return transport != Transport::capture; }
};

[[nodiscard]] Device parse_device(const std::string& name);
