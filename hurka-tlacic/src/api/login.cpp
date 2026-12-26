#include "api/login.hpp"
#include "util/bcrypt.hpp"
#include "util/hash.hpp"
#include "util/text.hpp"
#include <httplib.h>
#include <picosha2.h>
#include <algorithm>
#include <cstdint>
#include <string_view>
#include <utility>

namespace {
std::string decode_base64(std::string_view text) {
    constexpr std::string_view alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    text = text.substr(0, text.find_last_not_of('=') + 1);

    std::string bytes;
    std::uint32_t buffer = 0;
    int bits = 0;

    for (const char ch : text) {
        const auto value = alphabet.find(ch);
        if (value == std::string_view::npos) {
            return "";
        }
        buffer = buffer << 6 | static_cast<std::uint32_t>(value);
        bits += 6;
        if (bits >= 8) {
            bits -= 8;
            bytes += static_cast<char>(buffer >> bits & 0xff);
        }
    }

    return bytes;
}
}

Login::Login(std::vector<User> users, std::vector<std::string> tokens_sha256)
    : users(std::move(users)), tokens_sha256(std::move(tokens_sha256)) {}

bool Login::was_accepted(const std::string& key) {
    const std::lock_guard lock(accepted_mutex);
    return accepted.contains(key);
}

bool Login::matches_user(const std::string& name, const std::string& password) const {
    bool known = false;
    for (const auto& user : users) {
        if (user.name != name) {
            continue;
        }
        known = true;
        if (matches_bcrypt(password, user.password_bcrypt)) {
            return true;
        }
    }

    if (!known && !users.empty()) {
        // takes as long as a wrong password, so that user names cannot be guessed from the response time
        static_cast<void>(matches_bcrypt(password, users.front().password_bcrypt));
    }
    return false;
}

bool Login::accepts_user(const std::string& login) {
    const auto colon = login.find(':');
    if (colon == std::string::npos) {
        return false;
    }

    const auto key = picosha2::hash256_hex_string(login);
    if (was_accepted(key)) {
        return true;
    }

    const std::lock_guard bcrypt_lock(bcrypt_mutex);
    if (was_accepted(key)) {
        return true;
    }
    if (!matches_user(login.substr(0, colon), login.substr(colon + 1))) {
        return false;
    }

    const std::lock_guard lock(accepted_mutex);
    accepted.insert(key);
    return true;
}

bool Login::accepts_token(const std::string& token) const {
    const auto hash = picosha2::hash256_hex_string(token);
    return std::ranges::any_of(tokens_sha256, [&](const auto& expected) { return is_same_hash(hash, expected); });
}

bool Login::accepts(const httplib::Request& req) {
    if (req.get_header_value_count("Authorization") != 1) {
        return false;
    }

    const auto header = req.get_header_value("Authorization");
    const auto space = header.find(' ');
    if (space == std::string::npos) {
        return false;
    }

    const auto scheme = lowercase(header.substr(0, space));
    const auto credentials = std::string(trim(std::string_view(header).substr(space)));

    if (scheme == "bearer") {
        return accepts_token(credentials);
    }
    return scheme == "basic" && accepts_user(decode_base64(credentials));
}
