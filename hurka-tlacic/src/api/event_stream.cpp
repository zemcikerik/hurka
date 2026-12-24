#include "api/event_stream.hpp"
#include "api/json.hpp"
#include "api/requests.hpp"
#include "spool/spool.hpp"
#include <httplib.h>
#include <chrono>
#include <cstdint>
#include <iostream>
#include <optional>
#include <string>
#include <string_view>
#include <utility>

namespace {
constexpr auto keepalive_interval = std::chrono::seconds(15);

std::string sse(const std::uint64_t id, const std::string_view name, const Json& data) {
    std::string text = "id: " + std::to_string(id) + "\nevent: ";
    text += name;
    text += "\ndata: " + data.dump() + "\n\n";
    return text;
}

class EventStream {
    const Spool& spool;
    bool resuming;
    std::uint64_t cursor;

    std::string sync() {
        const auto [printers, last_event] = spool.snapshot();
        cursor = last_event;
        return sse(cursor, "sync", {{"id", std::to_string(cursor)}, {"type", "sync"}, {"printers", printers}});
    }
public:
    EventStream(const Spool& spool, const std::optional<std::uint64_t> last_event_id)
        : spool(spool), resuming(last_event_id), cursor(last_event_id.value_or(0)) {}

    std::string start() {
        std::string text = "retry: 2000\n\n";
        if (!resuming) {
            text += sync();
        }
        return text;
    }

    std::optional<std::string> next() {
        const auto batch = spool.events.wait(cursor, keepalive_interval);

        if (batch.closed) {
            return std::nullopt;
        }
        if (batch.gap) {
            return sync();
        }
        if (batch.events.empty()) {
            return ": keepalive\n\n";
        }

        cursor = batch.cursor;
        std::string text;

        for (const auto& event : batch.events) {
            text += sse(event.id, topic(event), event);
        }

        return text;
    }
};
}

void stream_events(const Spool& spool, LongRequests::Slot slot, const httplib::Request& req, httplib::Response& res) {
    res.set_header("X-Accel-Buffering", "no");
    res.set_chunked_content_provider(
        "text/event-stream",
        [slot = std::move(slot),
         stream = EventStream(spool, parse_decimal(req.get_header_value("Last-Event-ID")))](
            const std::size_t offset, httplib::DataSink& sink) mutable {
            try {
                const auto text = offset == 0 ? stream.start() : stream.next();

                if (text) {
                    return sink.write(text->data(), text->size());
                }

                sink.done();
                return true;
            } catch (const std::exception& e) {
                std::cerr << "Event stream: " << e.what() << '\n';
                return false;
            }
        });
}
