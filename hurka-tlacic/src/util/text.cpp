#include "util/text.hpp"
#include "util/iconv.hpp"
#include <algorithm>
#include <bit>
#include <cctype>
#include <cstring>

namespace {
constexpr const char* utf32 = std::endian::native == std::endian::little ? "UTF-32LE" : "UTF-32BE";
}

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

std::optional<std::u32string> from_utf8(const std::string_view text) {
    const auto bytes = Iconv(utf32, "UTF-8").convert(text);
    if (!bytes) {
        return std::nullopt;
    }

    std::u32string characters(bytes->size() / sizeof(char32_t), U'\0');
    std::memcpy(characters.data(), bytes->data(), bytes->size());
    return characters;
}

std::string to_utf8(const std::u32string_view text) {
    const std::string_view bytes(reinterpret_cast<const char*>(text.data()), text.size() * sizeof(char32_t));
    return Iconv("UTF-8", utf32).convert(bytes).value();
}
