#include "printing/output.hpp"
#include "printing/file_output.hpp"
#include "printing/tcp_output.hpp"
#include "storage/data_dir.hpp"
#include <fcntl.h>
#include <stdexcept>

std::unique_ptr<Output> open_output(const Printer& printer) {
    switch (printer.device.transport) {
    case Transport::usblp:
        return std::make_unique<FileOutput>(printer.device.path);

    case Transport::tcp:
        return std::make_unique<TcpOutput>(printer.device.address, printer.device.port);

    case Transport::capture:
        return std::make_unique<FileOutput>(data_dir + "/" + printer.id + ".bin",
                                            O_APPEND | O_CREAT | O_NOFOLLOW);
    }

    throw std::logic_error("Unknown transport");
}
