#pragma once
#include <string>
#include <string_view>

[[nodiscard]] std::string lowercase(std::string text) noexcept;
[[nodiscard]] std::string_view trim(std::string_view text) noexcept;
