#include "util/bcrypt.hpp"
#include "util/hash.hpp"
#include <array>
#include <cstddef>
#include <string_view>

extern "C" {
#include <crypt_blowfish.h>
}

namespace {
constexpr std::size_t max_secret = 72;
constexpr std::size_t hash_size = 60;
}

bool matches_bcrypt(const std::string& secret, const std::string& hash) {
    if (secret.size() > max_secret || secret.find('\0') != std::string::npos || hash.size() != hash_size) {
        return false;
    }

    std::array<char, hash_size + 1> output{};
    if (!_crypt_blowfish_rn(secret.c_str(), hash.c_str(), output.data(), static_cast<int>(output.size()))) {
        return false;
    }

    return is_same_hash(std::string_view(output.data(), hash_size), hash);
}
