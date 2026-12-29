#include "printing/encoding.hpp"
#include <algorithm>
#include <optional>
#include <stdexcept>

namespace {
struct Image {
    std::size_t begin, dots, end;
};

std::optional<Image> find_image(const std::string_view job, const std::size_t from) {
    constexpr std::string_view command = "\x1dv0";
    constexpr std::size_t header_size = 8;

    const auto begin = job.find(command, from);
    if (begin == std::string_view::npos || job.size() - begin < header_size) {
        return std::nullopt;
    }

    const auto number = [&](const std::size_t at) {
        return static_cast<unsigned char>(job[begin + at]) +
               std::size_t{256} * static_cast<unsigned char>(job[begin + at + 1]);
    };

    const auto dots = begin + header_size;
    return Image{begin, dots, std::min(dots + number(4) * number(6), job.size())};
}
}

std::string receipt_bytes(const Printer& printer, const std::string_view code_page, std::string text) {
    const auto printable = [](const unsigned char ch) {
        return is_ascii_text(ch);
    };

    std::string prefix = printer.initialize ? "\x1b@" : "";

    if (code_page != ascii_code_page) {
        const auto* const page = find_code_page(printer.code_pages, code_page);

        if (!page) {
            throw std::invalid_argument("code_page must be ascii or one of the code_pages of the printer");
        }
        if (text.empty()) {
            throw std::invalid_argument("Use one or more characters");
        }

        text = encode_text(*page, text);

        if (printer.cancel_kanji) {
            prefix += "\x1c.";
        }

        prefix += {'\x1b', 't', static_cast<char>(page->number)};
    } else if (text.empty() || !std::ranges::all_of(text, printable)) {
        throw std::invalid_argument("Use one or more printable ASCII characters or LF, or set a code_page");
    }

    if (text.back() != '\n') {
        text += '\n';
    }

    text.append(printer.feed_lines, '\n');
    return prefix + text;
}

std::string feed_bytes(const int lines) { return std::string(lines, '\n'); }

std::string drawer_bytes(const int pin, const int pulse_ms) {
    const auto on = static_cast<char>(pulse_ms / 2);
    const auto off = static_cast<char>(std::min(255, pulse_ms));
    return {'\x1b', 'p', pin == 2 ? '\0' : '\1', on, off};
}

std::string ending_bytes(const int feed_lines, const std::string_view stream, const std::size_t sent,
                         const std::size_t uncertain, const std::size_t padding) {
    auto dots = std::max(sent, padding), end = dots;

    for (auto image = find_image(stream, padding); image && image->begin < sent + uncertain;
         image = find_image(stream, image->end)) {
        if (image->end > sent) {
            dots = std::max(sent, image->dots);
            end = image->end;
        }
    }

    std::string bytes(stream.substr(sent, end - sent));
    const auto blank_from = uncertain > 0 ? 0 : dots - sent;

    std::fill(bytes.begin() + static_cast<std::ptrdiff_t>(blank_from), bytes.end(), '\0');
    return bytes + '\n' + feed_bytes(feed_lines);
}

std::string interrupted_ending_bytes(const int feed_lines, const std::string_view job,
                                     const std::size_t padding) {
    auto longest = padding;

    for (auto image = find_image(job, 0); image; image = find_image(job, image->end)) {
        longest = std::max(longest, image->end - image->begin);
    }

    return std::string(longest, '\0') + '\n' + feed_bytes(feed_lines);
}

std::size_t padding_size(const std::string_view ending) noexcept {
    return ending.find_last_not_of('\n') + 1;
}
