#pragma once
#include <optional>
#include <string>
#include <string_view>

[[nodiscard]] std::string lowercase(std::string text) noexcept;
[[nodiscard]] std::string_view trim(std::string_view text) noexcept;

[[nodiscard]] std::optional<std::u32string> from_utf8(std::string_view text);
[[nodiscard]] std::string to_utf8(std::u32string_view text);
