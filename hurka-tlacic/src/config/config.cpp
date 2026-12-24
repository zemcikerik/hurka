#include "config/config.hpp"
#include <yaml-cpp/yaml.h>
#include <regex>
#include <set>
#include <stdexcept>

namespace {
constexpr std::size_t max_printers = 32;
constexpr int max_feed_lines = 10;
constexpr int max_characters_per_line = 255;
constexpr int max_dots_per_line = 2048;

void check_keys(const YAML::Node& node, const std::set<std::string>& allowed) {
    if (!node.IsMap()) {
        throw std::runtime_error("Expected a YAML mapping");
    }

    std::set<std::string> seen;

    for (const auto& item : node) {
        const auto key = item.first.as<std::string>();
        if (!allowed.contains(key) || !seen.insert(key).second) {
            throw std::runtime_error("Unexpected or duplicate field: " + key);
        }
    }
}

YAML::Node read(const YAML::Node& map, const char* const key) {
    const auto node = map[key];

    if (!node || node.IsNull()) {
        throw std::runtime_error("Missing field: " + std::string(key));
    }

    return node;
}

void check_range(const char* const name, const int value, const int min, const int max) {
    if (value < min || value > max) {
        throw std::runtime_error(std::string(name) + " must be between " + std::to_string(min) +
                                 " and " + std::to_string(max));
    }
}

Printer parse_printer(const YAML::Node& entry) {
    check_keys(entry, {"id", "device", "feed_lines", "initialize", "characters_per_line",
                       "dots_per_line", "cash_drawer"});

    Printer p{
        .id = read(entry, "id").as<std::string>(),
        .device = parse_device(read(entry, "device").as<std::string>()),
        .feed_lines = read(entry, "feed_lines").as<int>(),
        .characters_per_line = read(entry, "characters_per_line").as<int>(),
        .dots_per_line = read(entry, "dots_per_line").as<int>(),
        .initialize = read(entry, "initialize").as<bool>(),
        .cash_drawer = read(entry, "cash_drawer").as<bool>(),
    };

    static const std::regex id(printer_id_pattern);
    if (!std::regex_match(p.id, id)) {
        throw std::runtime_error("Invalid printer id: " + p.id);
    }

    check_range("feed_lines", p.feed_lines, 0, max_feed_lines);
    check_range("characters_per_line", p.characters_per_line, 1, max_characters_per_line);
    check_range("dots_per_line", p.dots_per_line, 1, max_dots_per_line);
    return p;
}

std::vector<Printer> parse_printers(const YAML::Node& list) {
    if (!list.IsSequence() || list.size() == 0 || list.size() > max_printers) {
        throw std::runtime_error("Expected 1 to " + std::to_string(max_printers) + " printers");
    }

    std::vector<Printer> printers;
    std::set<std::string> ids, devices;

    for (const auto& entry : list) {
        auto p = parse_printer(entry);
        if (!ids.insert(p.id).second) {
            throw std::runtime_error("Duplicate printer id: " + p.id);
        }
        if (p.device.is_physical() && !devices.insert(p.device.name).second) {
            throw std::runtime_error("Duplicate device: " + p.device.name);
        }
        printers.push_back(std::move(p));
    }

    return printers;
}
}

Config load_config(const std::string& path) {
    const auto docs = YAML::LoadAllFromFile(path);
    if (docs.size() != 1) {
        throw std::runtime_error("Provide one YAML document");
    }

    const auto& root = docs.front();
    check_keys(root, {"printers", "port"});

    Config config{
        .printers = parse_printers(read(root, "printers")),
        .port = read(root, "port").as<int>(),
    };
    check_range("port", config.port, 1, 65535);
    return config;
}
