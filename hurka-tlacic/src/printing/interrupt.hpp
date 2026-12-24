#pragma once
#include <csignal>
#include <thread>

inline constexpr int interrupt_signal = SIGUSR1;

void install_interrupt_handler();
void interrupt(std::jthread& worker) noexcept;
