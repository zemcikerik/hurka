#include "util/text.hpp"
#include <algorithm>
#include <cctype>

std::string lowercase(std::string text) noexcept {
    constexpr auto lower = [](const unsigned char ch) { return std::tolower(ch); };
    std::ranges::transform(text, text.begin(), lower);
    return text;
}

std::string_view trim(const std::string_view text) noexcept {
    const auto first = text.find_first_not_of(" \t");

    return first != std::string_view::npos
        ? text.substr(first, text.find_last_not_of(" \t") - first + 1)
        : std::string_view{};
}
