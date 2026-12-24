#include "api/routes.hpp"
#include "api/event_stream.hpp"
#include "api/http_server.hpp"
#include "api/json.hpp"
#include "api/long_requests.hpp"
#include "api/requests.hpp"
#include "spool/spool.hpp"
#include <httplib.h>
#include <algorithm>
#include <chrono>
#include <memory>
#include <optional>
#include <string>

namespace {
using httplib::Request;
using httplib::Response;

constexpr int max_wait_seconds = 60;

const std::string api = "/api";
const std::string printer_path = api + "/printers/(" + printer_id_pattern + ")";
const std::string job_path = api + "/jobs/([1-9][0-9]{0,18})";

const Printer& find_printer(const Spool& spool, const Request& req) {
    const auto printer = std::ranges::find(spool.printers, req.matches[1].str(), &Printer::id);
    if (printer == spool.printers.end()) {
        throw RequestError(404, "Unknown printer");
    }
    return *printer;
}

Job existing_job(std::optional<Job> job) {
    if (!job) {
        throw RequestError(404, "Unknown job");
    }
    return *std::move(job);
}

using Decoder = JobRequest (*)(const Printer&, const Request&);

void submit(Spool& spool, const Request& req, Response& res, const Decoder decode) {
    const auto& printer = find_printer(spool, req);
    const auto [outcome, job] = spool.enqueue(printer, decode(printer, req));
    using enum Submission::Outcome;
    if (outcome == full) {
        throw RequestError(429, "Printer queue full");
    }
    if (outcome == conflict) {
        return reply(res, {{"error", "Idempotency-Key was already used for a different request"},
                           {"job", *job}}, 422);
    }
    res.set_header("Location", api + "/jobs/" + job->id);
    if (outcome == replayed) {
        res.set_header("Idempotent-Replayed", "true");
    }
    reply(res, *job, outcome == replayed ? 200 : 202);
}

void wait_for_job(const Spool& spool, LongRequests& long_requests, const Request& req,
                  Response& res) {
    const auto seconds = parse_decimal(req.get_param_value("wait"));
    if (!seconds || *seconds < 1 || *seconds > max_wait_seconds) {
        throw RequestError(400, "wait must be between 1 and " +
                                std::to_string(max_wait_seconds) + " seconds");
    }
    const auto slot = long_requests.acquire(res);
    reply(res, existing_job(spool.get(req.matches[1].str(), std::chrono::seconds(*seconds))));
}
}

void configure_routes(httplib::Server& server, Spool& spool) {
    server.Get(api + "/printers", [&spool](const Request&, Response& res) {
        reply(res, spool.snapshot().printers);
    });
    server.Get(printer_path, [&spool](const Request& req, Response& res) {
        reply(res, spool.state(find_printer(spool, req)));
    });

    const auto submission = [&spool](const Decoder decode) {
        return [&spool, decode](const Request& req, Response& res) {
            submit(spool, req, res, decode);
        };
    };
    server.Post(printer_path + "/jobs", submission(print_job));
    server.Post(printer_path + "/control/feed", submission(feed_job));
    server.Post(printer_path + "/control/drawer", submission(drawer_job));

    const auto pause = [&spool](const bool paused) {
        return [&spool, paused](const Request& req, Response& res) {
            const auto& printer = find_printer(spool, req);
            validate_empty_control(req);
            reply(res, spool.set_paused(printer, paused));
        };
    };
    server.Post(printer_path + "/control/pause", pause(true));
    server.Post(printer_path + "/control/resume", pause(false));

    const auto long_requests = std::make_shared<LongRequests>();
    server.Get(api + "/jobs", [&spool](const Request&, Response& res) {
        reply(res, spool.recent());
    });
    server.Get(job_path, [&spool, long_requests](const Request& req, Response& res) {
        if (req.has_param("wait")) {
            return wait_for_job(spool, *long_requests, req, res);
        }
        reply(res, existing_job(spool.get(req.matches[1].str())));
    });
    server.Delete(job_path, [&spool](const Request& req, Response& res) {
        const auto job = existing_job(spool.cancel(req.matches[1].str()));
        if (job.status != JobStatus::cancelled && job.status != JobStatus::printing) {
            throw RequestError(409, "This job has already finished");
        }
        // A job being printed is cancelled once the printer has stopped.
        reply(res, job, job.status == JobStatus::printing ? 202 : 200);
    });
    server.Get(api + "/events", [&spool, long_requests](const Request& req, Response& res) {
        stream_events(spool, long_requests->acquire(res), req, res);
    });
}
