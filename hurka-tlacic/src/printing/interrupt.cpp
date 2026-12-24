#include "printing/interrupt.hpp"
#include "util/posix.hpp"
#include <pthread.h>

void install_interrupt_handler() {
    struct sigaction action{};
    action.sa_handler = [](int) {};
    sigemptyset(&action.sa_mask);
    action.sa_flags = 0;

    if (sigaction(interrupt_signal, &action, nullptr) < 0) {
        throw_system_error("sigaction");
    }
}

void interrupt(std::jthread& worker) noexcept {
    pthread_kill(worker.native_handle(), interrupt_signal);
}
