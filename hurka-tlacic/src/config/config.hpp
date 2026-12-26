#pragma once
#include "printing/printer.hpp"
#include <string>
#include <vector>

struct User {
    std::string name, password_bcrypt;
};

struct Access {
    std::vector<std::string> allowed_hosts, allowed_origins;
    std::vector<User> users;
    std::vector<std::string> tokens_sha256;

    [[nodiscard]] bool requires_login() const noexcept {
        return !users.empty() || !tokens_sha256.empty();
    }
};

struct Config {
    std::vector<Printer> printers;
    std::string listen;
    int port;
    Access access;
};

[[nodiscard]] Config load_config(const std::string& path);
