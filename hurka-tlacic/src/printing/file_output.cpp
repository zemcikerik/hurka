#include "printing/file_output.hpp"
#include <fcntl.h>
#include <unistd.h>
#include <algorithm>
#include <cerrno>

namespace {
constexpr std::size_t transfer_size = 1024;
}

FileOutput::FileOutput(const std::string& path, const int extra_flags)
    : file(open(path.c_str(), O_WRONLY | O_CLOEXEC | O_NONBLOCK | extra_flags, 0600), "open") {
    const int flags = fcntl(file.get(), F_GETFL);
    if (flags < 0 || fcntl(file.get(), F_SETFL, flags & ~O_NONBLOCK) < 0) {
        throw_system_error("fcntl");
    }
}

void FileOutput::send(std::string_view bytes, const Progress& on_progress) {
    while (!bytes.empty()) {
        const auto n = write(file.get(), bytes.data(), std::min(bytes.size(), transfer_size));
        if (n > 0) {
            bytes.remove_prefix(n);
            if (!on_progress(n)) {
                return;
            }
        } else if (n < 0 && errno == EINTR) {
            throw_system_error("Interrupted by shutdown", ECANCELED);
        } else {
            throw_system_error("write", n ? errno : EIO);
        }
    }
}

std::size_t FileOutput::uncertain_bytes() const noexcept {
    return transfer_size;
}
