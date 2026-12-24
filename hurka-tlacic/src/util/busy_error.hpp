#pragma once
#include <stdexcept>

struct BusyError : std::runtime_error {
    using std::runtime_error::runtime_error;
};
