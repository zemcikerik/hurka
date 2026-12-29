#include "util/iconv.hpp"
#include <stdexcept>

Iconv::Iconv(const std::string& to, const std::string& from) : handle(iconv_open(to.c_str(), from.c_str())) {
    if (handle == reinterpret_cast<iconv_t>(-1)) {
        throw std::runtime_error("The system cannot convert " + from + " to " + to);
    }
}

Iconv::~Iconv() {
    iconv_close(handle);
}

std::optional<std::string> Iconv::convert(const std::string_view text) {
    constexpr auto failed = static_cast<std::size_t>(-1);
    constexpr std::size_t max_character = 4, max_ending = 16;

    std::string input(text);
    std::string output(input.size() * max_character + max_ending, '\0');
    auto* in = input.data();
    auto* out = output.data();
    auto in_left = input.size(), out_left = output.size();

    iconv(handle, nullptr, nullptr, nullptr, nullptr);
    if (iconv(handle, &in, &in_left, &out, &out_left) == failed ||
        iconv(handle, nullptr, nullptr, &out, &out_left) == failed) {
        return std::nullopt;
    }

    output.resize(output.size() - out_left);
    return output;
}
