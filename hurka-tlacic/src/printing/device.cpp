#include "printing/device.hpp"
#include <regex>
#include <stdexcept>

Device parse_device(const std::string& name) {
    static const std::regex usblp("usblp:(/dev/[!-~]+)");

    if (name == "capture") {
        return {Transport::capture, name, ""};
    }

    if (std::smatch match; std::regex_match(name, match, usblp)) {
        return {Transport::usblp, name, match[1]};
    }

    throw std::invalid_argument("Invalid device (use capture or usblp:/dev/usb/lpN): " + name);
}
