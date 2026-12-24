#pragma once
#include "printing/printer.hpp"
#include <cstddef>
#include <functional>
#include <memory>
#include <string_view>

inline constexpr std::size_t transfer_size = 1024;

class Output {
public:
    using Progress = std::function<bool(std::size_t)>;

    Output() = default;
    virtual ~Output() = default;
    Output(const Output&) = delete;
    Output& operator=(const Output&) = delete;
    virtual void send(std::string_view bytes, const Progress& on_progress) = 0;
};

[[nodiscard]] std::unique_ptr<Output> open_output(const Printer& printer);
