#include "api/access.hpp"
#include "api/http_server.hpp"
#include "api/routes.hpp"
#include "config/config.hpp"
#include "printing/interrupt.hpp"
#include "spool/spool.hpp"
#include "storage/data_dir.hpp"
#include "util/posix.hpp"
#include <httplib.h>
#include <chrono>
#include <csignal>
#include <iostream>
#include <stdexcept>
#include <string>
#include <string_view>
#include <thread>
#include <utility>

namespace {
std::string parse_config_path(const int argc, char** const argv) {
    std::string path = "config/printers.yaml";
    for (int i = 1; i < argc; ++i) {
        const std::string_view arg = argv[i];
        if (arg.starts_with('-')) {
            throw std::runtime_error("Usage: hurka [CONFIG]");
        }
        path = arg;
    }
    return path;
}

bool is_loopback(const std::string& address) {
    return address.starts_with("127.") || address == "::1";
}

void warn_without_login(const Config& config) {
    if (!config.access.requires_login() && !is_loopback(config.listen)) {
        std::cerr << "Warning: no users or tokens_sha256 configured. Anyone who can reach " << config.listen << " port "
                  << config.port << " can print, unless a proxy in front checks logins.\n";
    }
}

// Stops the server once it is running, so a signal during startup is not lost.
void stop_on_signal(const std::stop_token stop, const sigset_t& signals, httplib::Server& server,
                    Spool& spool) {
    const timespec interval{0, 200'000'000};
    bool requested = false;
    while (!stop.stop_requested()) {
        if (!requested) {
            requested = sigtimedwait(&signals, nullptr, &interval) > 0;
        } else {
            std::this_thread::sleep_for(std::chrono::milliseconds(10));
        }
        if (requested && server.is_running()) {
            // End event streams and job waits so the server's threads can finish.
            spool.events.close();
            server.stop();
            // Drain the printers while open HTTP requests finish.
            spool.stop();
            return;
        }
    }
}
}

int main(const int argc, char** const argv) try {
    auto config = load_config(parse_config_path(argc, argv));
    const auto data_lock = lock_data_dir();
    const auto stop_signals = block_signals({SIGINT, SIGTERM});
    std::signal(SIGPIPE, SIG_IGN);

    // Finish all startup checks before workers start printing.
    httplib::Server server;
    configure_http(server);
    warn_without_login(config);
    configure_access(server, std::move(config.access));
    if (!server.bind_to_port(config.listen, config.port)) {
        throw std::runtime_error("Cannot bind " + config.listen + " port " +
                                 std::to_string(config.port));
    }
    Spool spool(std::move(config.printers));
    // Only workers, started above, receive the write interrupt.
    block_signals({interrupt_signal});
    configure_routes(server, spool);

    const std::jthread shutdown([&](const std::stop_token stop) {
        stop_on_signal(stop, stop_signals, server, spool);
    });
    std::cerr << "Hurka listening on " << config.listen << " port " << config.port << '\n';
    return server.listen_after_bind() ? 0 : 1;
} catch (const std::exception& e) {
    std::cerr << e.what() << '\n';
    return 1;
}
