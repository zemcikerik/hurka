#pragma once
#include <string>
#include <string_view>
#include <vector>

inline constexpr char ascii_code_page[] = "ascii";

struct CodePage {
    std::string name;
    int number;
    std::string description;
    std::u32string characters;
};

[[nodiscard]] constexpr bool is_ascii_text(const char32_t ch) noexcept {
    return ch == U'\n' || (ch >= 32 && ch <= 126);
}

[[nodiscard]] const CodePage* find_code_page(const std::vector<CodePage>& pages, std::string_view name) noexcept;
[[nodiscard]] std::u32string code_page_characters(const std::string& name);
[[nodiscard]] std::string encode_text(const CodePage& page, std::string_view text);
