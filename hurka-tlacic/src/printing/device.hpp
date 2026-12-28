#pragma once
#include <netinet/in.h>
#include <cstdint>
#include <string>

enum class Transport {
    usblp,
    tcp,
    capture,
};

struct Device {
    Transport transport;
    std::string name;
    std::string path = {};
    in_addr address = {};
    std::uint16_t port = 0;

    [[nodiscard]] bool is_physical() const noexcept { return transport != Transport::capture; }
};

[[nodiscard]] Device parse_device(const std::string& name);
