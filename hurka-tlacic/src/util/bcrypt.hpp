#pragma once
#include <string>

[[nodiscard]] bool matches_bcrypt(const std::string& secret, const std::string& hash);
