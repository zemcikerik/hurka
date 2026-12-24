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

namespace {
struct Options {
    std::string listen = "127.0.0.1";
    std::string config = "config/printers.yaml";
};

Options parse_options(const int argc, char** const argv) {
    Options options;
    for (int i = 1; i < argc; ++i) {
        const std::string_view arg = argv[i];
        if (arg == "--listen" && i + 1 < argc) {
            options.listen = argv[++i];
        } else if (arg.starts_with('-')) {
            throw std::runtime_error("Usage: hurka [--listen ADDRESS] [CONFIG]");
        } else {
            options.config = arg;
        }
    }
    return options;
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
    const auto options = parse_options(argc, argv);
    auto config = load_config(options.config);
    const auto data_lock = lock_data_dir();
    const auto stop_signals = block_signals({SIGINT, SIGTERM});
    std::signal(SIGPIPE, SIG_IGN);

    // Finish all startup checks before workers start printing.
    httplib::Server server;
    configure_http(server);
    if (!server.bind_to_port(options.listen, config.port)) {
        throw std::runtime_error("Cannot bind " + options.listen + " port " +
                                 std::to_string(config.port));
    }
    Spool spool(std::move(config.printers));
    // Only workers, started above, receive the write interrupt.
    block_signals({interrupt_signal});
    configure_routes(server, spool);

    const std::jthread shutdown([&](const std::stop_token stop) {
        stop_on_signal(stop, stop_signals, server, spool);
    });
    std::cerr << "Hurka listening on " << options.listen << " port " << config.port << '\n';
    return server.listen_after_bind() ? 0 : 1;
} catch (const std::exception& e) {
    std::cerr << e.what() << '\n';
    return 1;
}
