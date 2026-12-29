#pragma once
#include "printing/printer.hpp"
#include <cstddef>
#include <string>
#include <string_view>

[[nodiscard]] std::string receipt_bytes(const Printer& printer, std::string_view code_page, std::string text);
[[nodiscard]] std::string feed_bytes(int lines);
[[nodiscard]] std::string drawer_bytes(int pin, int pulse_ms);

[[nodiscard]] std::string ending_bytes(int feed_lines, std::string_view stream, std::size_t sent,
                                       std::size_t uncertain, std::size_t padding);
[[nodiscard]] std::string interrupted_ending_bytes(int feed_lines, std::string_view job, std::size_t padding);
[[nodiscard]] std::size_t padding_size(std::string_view ending) noexcept;
