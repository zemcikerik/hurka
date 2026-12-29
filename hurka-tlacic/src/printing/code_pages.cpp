#include "printing/code_pages.hpp"
#include "util/iconv.hpp"
#include "util/text.hpp"
#include <algorithm>
#include <cerrno>
#include <cstdint>
#include <format>
#include <stdexcept>

namespace {
constexpr char32_t undefined = U'\uFFFD';

Iconv open_code_page(const std::string& name) {
    try {
        return Iconv("UTF-8", name);
    } catch (const std::runtime_error&) {
        throw std::runtime_error("Unknown code page: " + name);
    }
}
}

const CodePage* find_code_page(const std::vector<CodePage>& pages, const std::string_view name) noexcept {
    const auto page = std::ranges::find(pages, name, &CodePage::name);
    return page != pages.end() ? &*page : nullptr;
}

std::u32string code_page_characters(const std::string& name) {
    auto page = open_code_page(name);
    const auto decode = [&](const int byte) {
        const auto bytes = page.convert(std::string(1, static_cast<char>(byte)));
        if (!bytes && errno == EINVAL) {
            throw std::runtime_error("Code page does not use one byte per character: " + name);
        }
        const auto text = from_utf8(bytes.value_or("")).value();
        return text.size() == 1 ? text.front() : undefined;
    };

    for (int byte = 32; byte <= 126; ++byte) {
        if (decode(byte) != static_cast<char32_t>(byte)) {
            throw std::runtime_error("Code page does not extend ASCII: " + name);
        }
    }

    std::u32string characters;
    for (int byte = 0x80; byte <= 0xff; ++byte) {
        const auto ch = decode(byte);
        characters += ch < 0xa0 ? undefined : ch;
    }

    if (characters.find_first_not_of(undefined) == std::u32string::npos) {
        throw std::runtime_error("Code page only has ASCII: " + name);
    }
    return characters;
}

std::string encode_text(const CodePage& page, const std::string_view text) {
    const auto characters = from_utf8(text).value();
    std::string bytes;
    bytes.reserve(characters.size());

    for (const auto ch : characters) {
        if (is_ascii_text(ch)) {
            bytes += static_cast<char>(ch);
            continue;
        }

        const auto index = ch == undefined ? std::u32string::npos : page.characters.find(ch);
        if (index == std::u32string::npos) {
            throw std::invalid_argument(std::format("Character U+{:04X} is not in code page {}",
                                                    static_cast<std::uint32_t>(ch), page.name));
        }
        bytes += static_cast<char>(0x80 + index);
    }

    return bytes;
}
