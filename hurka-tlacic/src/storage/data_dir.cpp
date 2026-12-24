#include "storage/data_dir.hpp"
#include <fcntl.h>
#include <sys/file.h>
#include <sys/stat.h>
#include <filesystem>
#include <stdexcept>
#include <system_error>

FileDescriptor lock_data_dir() {
    umask(0077);
    std::filesystem::create_directories(data_dir);

    try {
        const auto path = data_dir + "/server.lock";
        FileDescriptor lock(open(path.c_str(), O_CREAT | O_RDWR | O_CLOEXEC, 0600), "open");
        if (flock(lock.get(), LOCK_EX | LOCK_NB) < 0) {
            throw_system_error("flock");
        }
        return lock;
    } catch (const std::system_error&) {
        throw std::runtime_error(
            "Cannot lock data directory. Check permissions and other instances.");
    }
}
