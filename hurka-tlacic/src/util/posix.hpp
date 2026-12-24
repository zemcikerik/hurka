#pragma once
#include <cerrno>
#include <csignal>
#include <initializer_list>

[[noreturn]] void throw_system_error(const char* what, int error = errno);

class FileDescriptor {
    int fd;
public:
    FileDescriptor(int fd, const char* call);
    ~FileDescriptor();
    FileDescriptor(FileDescriptor&& other) noexcept;
    FileDescriptor& operator=(FileDescriptor&&) = delete;
    [[nodiscard]] int get() const noexcept { return fd; }
};

sigset_t block_signals(std::initializer_list<int> signals) noexcept;
