#pragma once
#include "printing/printer.hpp"
#include <cstddef>
#include <functional>
#include <memory>
#include <string_view>

class Output {
public:
    using Progress = std::function<bool(std::size_t)>;

    Output() = default;
    virtual ~Output() = default;
    Output(const Output&) = delete;
    Output& operator=(const Output&) = delete;
    virtual void send(std::string_view bytes, const Progress& on_progress) = 0;

    [[nodiscard]] virtual bool reusable() noexcept { return false; }
    [[nodiscard]] virtual std::size_t uncertain_bytes() const noexcept = 0;
};

[[nodiscard]] std::unique_ptr<Output> open_output(const Printer& printer);
