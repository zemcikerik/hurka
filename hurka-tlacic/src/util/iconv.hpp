#pragma once
#include <iconv.h>
#include <optional>
#include <string>
#include <string_view>

class Iconv {
    iconv_t handle;
public:
    Iconv(const std::string& to, const std::string& from);
    ~Iconv();
    Iconv(const Iconv&) = delete;
    Iconv& operator=(const Iconv&) = delete;

    [[nodiscard]] std::optional<std::string> convert(std::string_view text);
};
