#include "util/posix.hpp"
#include <unistd.h>
#include <system_error>
#include <utility>

void throw_system_error(const char* const what, const int error) {
    throw std::system_error(error, std::generic_category(), what);
}

FileDescriptor::FileDescriptor(const int fd, const char* const call) : fd(fd) {
    if (fd < 0) {
        throw_system_error(call);
    }
}

FileDescriptor::~FileDescriptor() {
    if (fd >= 0) {
        close(fd);
    }
}

FileDescriptor::FileDescriptor(FileDescriptor&& other) noexcept
    : fd(std::exchange(other.fd, -1)) {}

sigset_t block_signals(const std::initializer_list<int> signals) noexcept {
    sigset_t set;
    sigemptyset(&set);

    for (const int signal : signals) {
        sigaddset(&set, signal);
    }

    pthread_sigmask(SIG_BLOCK, &set, nullptr);
    return set;
}
