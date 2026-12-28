#pragma once
#include "printing/output.hpp"
#include "util/posix.hpp"
#include <string>

class FileOutput final : public Output {
    FileDescriptor file;
public:
    explicit FileOutput(const std::string& path, int extra_flags = 0);
    void send(std::string_view bytes, const Progress& on_progress) override;
    [[nodiscard]] std::size_t uncertain_bytes() const noexcept override;
};
