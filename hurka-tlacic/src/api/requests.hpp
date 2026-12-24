#pragma once
#include "printing/printer.hpp"
#include "spool/job.hpp"
#include <cstdint>
#include <optional>
#include <string_view>

namespace httplib { struct Request; }

[[nodiscard]] std::optional<std::uint64_t> parse_decimal(std::string_view text) noexcept;

[[nodiscard]] JobRequest print_job(const Printer& printer, const httplib::Request& req);
[[nodiscard]] JobRequest feed_job(const Printer& printer, const httplib::Request& req);
[[nodiscard]] JobRequest drawer_job(const Printer& printer, const httplib::Request& req);
void validate_empty_control(const httplib::Request& req);
