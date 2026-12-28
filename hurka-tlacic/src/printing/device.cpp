#include "printing/device.hpp"
#include <arpa/inet.h>
#include <regex>
#include <stdexcept>

Device parse_device(const std::string& name) {
    static const std::regex usblp("usblp:(/dev/[!-~]+)");
    static const std::regex tcp("tcp:([0-9.]+):([1-9][0-9]{0,4})");

    if (name == "capture") {
        return {.transport = Transport::capture, .name = name};
    }

    if (std::smatch match; std::regex_match(name, match, usblp)) {
        return {.transport = Transport::usblp, .name = name, .path = match[1]};
    }

    if (std::smatch match; std::regex_match(name, match, tcp)) {
        in_addr address{};
        const int port = std::stoi(match[2]);
        if (inet_pton(AF_INET, match[1].str().c_str(), &address) == 1 && port <= 65535) {
            return {.transport = Transport::tcp,
                    .name = name,
                    .address = address,
                    .port = static_cast<std::uint16_t>(port)};
        }
    }

    throw std::invalid_argument("Invalid device (use capture, usblp:/dev/usb/lpN or tcp:IPV4:PORT): " + name);
}
