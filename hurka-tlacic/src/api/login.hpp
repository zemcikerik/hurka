#pragma once
#include "config/config.hpp"
#include <mutex>
#include <set>
#include <string>
#include <vector>

namespace httplib { struct Request; }

class Login {
    const std::vector<User> users;
    const std::vector<std::string> tokens_sha256;

    std::mutex accepted_mutex, bcrypt_mutex;
    std::set<std::string> accepted;

    [[nodiscard]] bool was_accepted(const std::string& key);
    [[nodiscard]] bool matches_user(const std::string& name, const std::string& password) const;
    [[nodiscard]] bool accepts_user(const std::string& login);
    [[nodiscard]] bool accepts_token(const std::string& token) const;
public:
    Login(std::vector<User> users, std::vector<std::string> tokens_sha256);

    [[nodiscard]] bool accepts(const httplib::Request& req);
};
