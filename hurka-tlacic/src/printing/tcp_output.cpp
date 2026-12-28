#include "printing/tcp_output.hpp"
#include <linux/sockios.h>
#include <netinet/in.h>
#include <netinet/tcp.h>
#include <poll.h>
#include <sys/ioctl.h>
#include <sys/socket.h>
#include <algorithm>
#include <array>
#include <cerrno>
#include <chrono>
#include <system_error>

namespace {
using namespace std::chrono_literals;
using Clock = std::chrono::steady_clock;

constexpr int connect_timeout_ms = 3000;
constexpr int poll_interval_ms = 10;
constexpr int stalled_poll_interval_ms = 100;
constexpr auto stalled_after = 1000ms;
constexpr std::size_t window = 16 * 1024;

constexpr int keepalive_idle_s = 5;
constexpr int keepalive_interval_s = 2;
constexpr int keepalive_probes = 3;
constexpr int max_unanswered = 6;
constexpr unsigned min_silence_ms = 15'000;
constexpr int max_retry_interval_ms = 5000;

constexpr unsigned recent_answer_ms = 1000;
constexpr auto answer_timeout = 1000ms;
constexpr auto close_timeout = 1000ms;

// added in Linux 6.15, missing in older headers
#ifndef TCP_RTO_MAX_MS
#define TCP_RTO_MAX_MS 44
#endif

void set_option(const int socket, const int level, const int option, const int value) {
    if (setsockopt(socket, level, option, &value, sizeof value) < 0) {
        throw_system_error("setsockopt");
    }
}

void limit_retry_interval(const int socket) {
    setsockopt(socket, IPPROTO_TCP, TCP_RTO_MAX_MS, &max_retry_interval_ms, sizeof max_retry_interval_ms);
}

void connect_with_timeout(const int socket, const sockaddr_in& address) {
    if (connect(socket, reinterpret_cast<const sockaddr*>(&address), sizeof address) == 0) {
        return;
    }
    if (errno != EINPROGRESS) {
        throw_system_error("connect");
    }

    pollfd connecting{socket, POLLOUT, 0};
    const int ready = poll(&connecting, 1, connect_timeout_ms);
    if (ready <= 0) {
        throw_system_error("connect", ready < 0 ? errno : ETIMEDOUT);
    }

    int error = 0;
    socklen_t size = sizeof error;
    if (getsockopt(socket, SOL_SOCKET, SO_ERROR, &error, &size) < 0) {
        throw_system_error("getsockopt");
    }
    if (error != 0) {
        throw_system_error("connect", error);
    }
}

tcp_info connection_info(const int socket) {
    tcp_info info{};
    socklen_t size = sizeof info;

    if (getsockopt(socket, IPPROTO_TCP, TCP_INFO, &info, &size) < 0) {
        throw_system_error("getsockopt");
    }

    return info;
}

unsigned silence_ms(const tcp_info& info) {
    return std::min(info.tcpi_last_ack_recv, info.tcpi_last_data_recv);
}

bool answered_recently(const int socket) {
    return silence_ms(connection_info(socket)) < recent_answer_ms;
}

void close_gracefully(const int socket) noexcept {
    if (shutdown(socket, SHUT_WR) < 0) {
        return;
    }

    const auto deadline = Clock::now() + close_timeout;
    std::array<char, 1024> buffer;

    while (true) {
        const auto left = std::chrono::ceil<std::chrono::milliseconds>(deadline - Clock::now()).count();
        pollfd input{socket, POLLIN, 0};

        if (left <= 0 || poll(&input, 1, static_cast<int>(left)) <= 0 || recv(socket, buffer.data(), buffer.size(), 0) <= 0) {
            return;
        }
    }
}
}

TcpOutput::TcpOutput(const in_addr address, const std::uint16_t port)
    : socket(::socket(AF_INET, SOCK_STREAM | SOCK_CLOEXEC | SOCK_NONBLOCK, 0), "socket") {
    sockaddr_in target{};
    target.sin_family = AF_INET;
    target.sin_port = htons(port);
    target.sin_addr = address;

    set_option(socket.get(), IPPROTO_TCP, TCP_NODELAY, 1);
    set_option(socket.get(), SOL_SOCKET, SO_KEEPALIVE, 1);
    set_option(socket.get(), IPPROTO_TCP, TCP_KEEPIDLE, keepalive_idle_s);
    set_option(socket.get(), IPPROTO_TCP, TCP_KEEPINTVL, keepalive_interval_s);
    set_option(socket.get(), IPPROTO_TCP, TCP_KEEPCNT, keepalive_probes);
    limit_retry_interval(socket.get());
    connect_with_timeout(socket.get(), target);
}

TcpOutput::~TcpOutput() {
    int pending = 0;

    if (ioctl(socket.get(), SIOCOUTQ, &pending) == 0 && pending > 0) {
        constexpr linger reset{1, 0};
        setsockopt(socket.get(), SOL_SOCKET, SO_LINGER, &reset, sizeof reset);
        return;
    }

    close_gracefully(socket.get());
}

void TcpOutput::send(const std::string_view bytes, const Progress& on_progress) {
    std::size_t written = 0, acknowledged = 0;
    bool stopping = false, open = true;
    auto last_progress = Clock::now();
    send_failed = true;

    while (acknowledged < (stopping ? written : bytes.size())) {
        if (!stopping) {
            const auto free = window - (written - acknowledged);
            written += write_some(bytes.substr(written, free));
        }

        const bool stalled = Clock::now() - last_progress > stalled_after;
        wait_for_input(open, stalled ? stalled_poll_interval_ms : poll_interval_ms);
        open = open && discard_input();

        const auto received = written - unacknowledged();
        if (received > acknowledged) {
            stopping |= !on_progress(received - acknowledged);
            acknowledged = received;
            last_progress = Clock::now();
        } else {
            check_reachable();
        }
    }

    send_failed = false;
}

bool TcpOutput::reusable() noexcept try {
    if (send_failed) {
        return false;
    }

    if (!answered_recently(socket.get())) {
        set_option(socket.get(), IPPROTO_TCP, TCP_KEEPIDLE, 1);

        const auto deadline = Clock::now() + answer_timeout;

        while (!answered_recently(socket.get())) {
            if (Clock::now() >= deadline || !discard_input()) {
                return false;
            }
            wait_for_input(true, poll_interval_ms);
        }

        set_option(socket.get(), IPPROTO_TCP, TCP_KEEPIDLE, keepalive_idle_s);
    }

    return discard_input();
} catch (const std::system_error&) {
    return false;
}

std::size_t TcpOutput::uncertain_bytes() const noexcept {
    return window;
}

std::size_t TcpOutput::unacknowledged() const {
    int bytes = 0;

    if (ioctl(socket.get(), SIOCOUTQ, &bytes) < 0) {
        throw_system_error("ioctl");
    }

    return bytes;
}

std::size_t TcpOutput::write_some(const std::string_view bytes) {
    if (bytes.empty()) {
        return 0;
    }

    const auto n = ::send(socket.get(), bytes.data(), bytes.size(), MSG_NOSIGNAL);
    if (n < 0 && errno != EAGAIN && errno != EINTR) {
        throw_system_error("send");
    }
    return std::max<ssize_t>(n, 0);
}

void TcpOutput::wait_for_input(const bool open, const int timeout_ms) {
    pollfd input{socket.get(), static_cast<short>(open ? POLLIN : 0), 0};

    if (poll(&input, 1, timeout_ms) < 0) {
        if (errno == EINTR) {
            throw_system_error("Interrupted by shutdown", ECANCELED);
        }
        throw_system_error("poll");
    }
}

bool TcpOutput::discard_input() {
    std::array<char, 1024> buffer;
    const auto n = recv(socket.get(), buffer.data(), buffer.size(), 0);

    if (n < 0 && errno != EAGAIN && errno != EINTR) {
        throw_system_error("recv");
    }

    return n != 0;
}

void TcpOutput::check_reachable() const {
    const auto info = connection_info(socket.get());

    if (info.tcpi_state == TCP_CLOSE) {
        throw_system_error("Connection closed by printer", ECONNRESET);
    }

    if ((info.tcpi_retransmits >= max_unanswered || info.tcpi_probes >= max_unanswered) && silence_ms(info) >= min_silence_ms) {
        throw_system_error("Printer stopped responding", ETIMEDOUT);
    }
}
