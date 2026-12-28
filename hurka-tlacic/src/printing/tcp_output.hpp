#pragma once
#include "printing/output.hpp"
#include "util/posix.hpp"
#include <netinet/in.h>
#include <cstdint>
#include <string_view>

class TcpOutput final : public Output {
    FileDescriptor socket;
    bool send_failed = false;

    [[nodiscard]] std::size_t unacknowledged() const;
    [[nodiscard]] std::size_t write_some(std::string_view bytes);
    [[nodiscard]] bool discard_input();
    void wait_for_input(bool open, int timeout_ms);
    void check_reachable() const;
public:
    TcpOutput(in_addr address, std::uint16_t port);
    ~TcpOutput() override;
    void send(std::string_view bytes, const Progress& on_progress) override;
    [[nodiscard]] bool reusable() noexcept override;
    [[nodiscard]] std::size_t uncertain_bytes() const noexcept override;
};
