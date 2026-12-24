#pragma once
#include "util/posix.hpp"
#include <string>

inline const std::string data_dir = "data";
[[nodiscard]] FileDescriptor lock_data_dir();
