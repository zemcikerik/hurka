#include "config/config.hpp"
#include "util/text.hpp"
#include <arpa/inet.h>
#include <yaml-cpp/yaml.h>
#include <regex>
#include <set>
#include <stdexcept>
#include <string_view>
#include <utility>

namespace {
constexpr std::size_t max_printers = 32;
constexpr int max_feed_lines = 10;
constexpr int max_characters_per_line = 255;
constexpr int max_dots_per_line = 2048;
constexpr std::size_t max_code_pages = 32;
constexpr int max_code_page_number = 255;
constexpr std::size_t max_code_page_description = 200;
constexpr std::size_t max_access_value = 300;

struct Format {
    std::regex pattern;
    std::string expected;
};

const Format code_page_name_format{
    std::regex("(?!ascii$)[a-z0-9][a-z0-9_-]{0,31}"),
    "a lowercase code page name such as cp852, except ascii"
};
const Format host_format{
    std::regex(R"([a-z0-9_-]+(\.[a-z0-9_-]+)*)", std::regex::icase),
    "a name such as print.example.com, without a scheme or port"
};
const Format origin_format{
    std::regex(R"(https?://([a-z0-9_-]+(\.[a-z0-9_-]+)*|\[[0-9a-f:.]+\])(:[0-9]{1,5})?)", std::regex::icase),
    "an origin such as https://app.example.com, without a path"
};
const Format bcrypt_format{
    std::regex(R"(\$2[aby]\$(0[4-9]|1[0-4])\$[./A-Za-z0-9]{53})"),
    "a bcrypt hash, starting with $2b$ or $2y$ and with a cost of at most 14"
};
const Format sha256_format{
    std::regex("[0-9a-f]{64}", std::regex::icase),
    "a SHA-256 hash of 64 hexadecimal digits"
};
const Format user_name_format{
    std::regex("[!-9;-~]+"),
    "printable ASCII characters without spaces and colons"
};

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

template <typename T>
T read_optional(const YAML::Node& map, const char* const key, T fallback) {
    const auto node = map[key];
    return !node || node.IsNull() ? std::move(fallback) : node.as<T>();
}

void check_range(const std::string& name, const int value, const int min, const int max) {
    if (value < min || value > max) {
        throw std::runtime_error(name + " must be between " + std::to_string(min) +
                                 " and " + std::to_string(max));
    }
}

template <typename Parse>
void parse_optional_list(const YAML::Node& root, const std::string& name, const Parse parse) {
    const auto list = root[name];
    if (!list || list.IsNull()) {
        return;
    }
    if (!list.IsSequence()) {
        throw std::runtime_error(name + " must be a list");
    }

    std::size_t number = 0;
    for (const auto& entry : list) {
        parse(entry, name + " entry " + std::to_string(++number));
    }
}

std::string parse_value(const YAML::Node& node, const std::string& name, const Format& format) {
    auto value = node.IsScalar() ? node.as<std::string>() : "";
    if (value.size() > max_access_value || !std::regex_match(value, format.pattern)) {
        throw std::runtime_error(name + " must be " + format.expected);
    }
    return value;
}

std::vector<CodePage> parse_code_pages(const YAML::Node& entry) {
    std::vector<CodePage> pages;

    parse_optional_list(entry, "code_pages", [&](const YAML::Node& item, const std::string& item_name) {
        check_keys(item, {"name", "number", "description"});

        auto name = parse_value(read(item, "name"), item_name + " name", code_page_name_format);
        if (find_code_page(pages, name)) {
            throw std::runtime_error("Duplicate code page: " + name);
        }

        const auto number = read(item, "number").as<int>();
        check_range(item_name + " number", number, 0, max_code_page_number);

        auto description = read_optional<std::string>(item, "description", "");
        if (!from_utf8(description)) {
            throw std::runtime_error(item_name + " description must be in UTF-8");
        }
        if (description.size() > max_code_page_description) {
            throw std::runtime_error(item_name + " description must have at most " +
                                     std::to_string(max_code_page_description) + " bytes");
        }

        auto characters = code_page_characters(name);
        pages.push_back({std::move(name), number, std::move(description), std::move(characters)});
    });

    if (pages.size() > max_code_pages) {
        throw std::runtime_error("code_pages must have at most " + std::to_string(max_code_pages) + " entries");
    }
    return pages;
}

std::string parse_code_page(const YAML::Node& entry, const std::vector<CodePage>& pages) {
    auto name = read_optional<std::string>(entry, "code_page", ascii_code_page);
    if (name != ascii_code_page && !find_code_page(pages, name)) {
        throw std::runtime_error("code_page must be ascii or one of the code_pages of the printer: " + name);
    }
    return name;
}

Printer parse_printer(const YAML::Node& entry) {
    check_keys(entry, {"id", "device", "feed_lines", "initialize", "characters_per_line",
                       "dots_per_line", "cash_drawer", "cancel_kanji", "code_page", "code_pages"});

    auto code_pages = parse_code_pages(entry);
    auto code_page = parse_code_page(entry, code_pages);

    Printer p{
        .id = read(entry, "id").as<std::string>(),
        .device = parse_device(read(entry, "device").as<std::string>()),
        .feed_lines = read(entry, "feed_lines").as<int>(),
        .characters_per_line = read(entry, "characters_per_line").as<int>(),
        .dots_per_line = read(entry, "dots_per_line").as<int>(),
        .initialize = read(entry, "initialize").as<bool>(),
        .cash_drawer = read(entry, "cash_drawer").as<bool>(),
        .cancel_kanji = read_optional(entry, "cancel_kanji", false),
        .code_page = std::move(code_page),
        .code_pages = std::move(code_pages),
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

std::vector<std::string> parse_values(const YAML::Node& root, const std::string& name, const Format& format) {
    std::vector<std::string> values;
    parse_optional_list(root, name, [&](const YAML::Node& entry, const std::string& entry_name) {
        values.push_back(lowercase(parse_value(entry, entry_name, format)));
    });
    return values;
}

std::vector<User> parse_users(const YAML::Node& root) {
    std::vector<User> users;
    parse_optional_list(root, "users", [&](const YAML::Node& entry, const std::string& entry_name) {
        check_keys(entry, {"name", "password_bcrypt"});
        users.push_back({
            .name = parse_value(read(entry, "name"), entry_name + " name", user_name_format),
            .password_bcrypt =
                parse_value(read(entry, "password_bcrypt"), entry_name + " password_bcrypt", bcrypt_format),
        });
    });
    return users;
}

std::string without_default_port(std::string origin) {
    const std::string_view port = origin.starts_with("https:") ? ":443" : ":80";
    if (origin.ends_with(port)) {
        origin.resize(origin.size() - port.size());
    }
    return origin;
}

Access parse_access(const YAML::Node& root) {
    Access access{
        .allowed_hosts = parse_values(root, "allowed_hosts", host_format),
        .allowed_origins = parse_values(root, "allowed_origins", origin_format),
        .users = parse_users(root),
        .tokens_sha256 = parse_values(root, "tokens_sha256", sha256_format),
    };
    for (auto& origin : access.allowed_origins) {
        origin = without_default_port(std::move(origin));
    }
    return access;
}

std::string parse_listen(const YAML::Node& node) {
    auto address = node.as<std::string>();
    in6_addr parsed{};
    if (inet_pton(AF_INET, address.c_str(), &parsed) != 1 && inet_pton(AF_INET6, address.c_str(), &parsed) != 1) {
        throw std::runtime_error("listen must be an IP address: " + address);
    }
    return address;
}
}

Config load_config(const std::string& path) {
    const auto docs = YAML::LoadAllFromFile(path);
    if (docs.size() != 1) {
        throw std::runtime_error("Provide one YAML document");
    }

    const auto& root = docs.front();
    check_keys(root, {"printers", "listen", "port", "allowed_hosts", "allowed_origins", "users", "tokens_sha256"});

    Config config{
        .printers = parse_printers(read(root, "printers")),
        .listen = parse_listen(read(root, "listen")),
        .port = read(root, "port").as<int>(),
        .access = parse_access(root),
    };
    check_range("port", config.port, 1, 65535);
    return config;
}
