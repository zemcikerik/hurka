#include "spool/job_store.hpp"
#include "storage/data_dir.hpp"
#include <SQLiteCpp/SQLiteCpp.h>
#include <SQLiteCpp/VariadicBind.h>
#include <stdexcept>

namespace {
constexpr long long max_queued = 100;
constexpr int history_kept = 1000;
constexpr int jobs_listed = 100;
constexpr char keys_kept[] = "-24 hours";
constexpr int open_timeout_ms = 5000;

const std::string now = "strftime('%Y-%m-%dT%H:%M:%SZ','now')";

const std::string select_jobs =
    "SELECT id,printer,kind,status,created,error,idempotency_key FROM jobs";

template <typename... Args>
SQLite::Statement query(const SQLite::Database& db, const std::string& sql, const Args&... args) {
    SQLite::Statement statement(db, sql);

    if constexpr (sizeof...(args) > 0) {
        SQLite::bind(statement, args...);
    }

    return statement;
}

void bind_or_null(SQLite::Statement& statement, const int index, const std::string& value) {
    if (value.empty()) {
        statement.bind(index);
    } else {
        statement.bind(index, value);
    }
}

std::optional<std::string> optional_text(const SQLite::Column& column) {
    return column.isNull() ? std::nullopt : std::optional(column.getString());
}

Job read_job(const SQLite::Statement& row) {
    return {.id = row.getColumn(0).getString(),
            .printer = row.getColumn(1).getString(),
            .kind = row.getColumn(2).getString(),
            .status = parse_job_status(row.getColumn(3).getString()),
            .created_at = row.getColumn(4).getString(),
            .error = row.getColumn(5).getString(),
            .idempotency_key = optional_text(row.getColumn(6))};
}

std::optional<JobStore::Claim> read_claim(const SQLite::Database& db, SQLite::Statement job) {
    if (!job.executeStep()) {
        return std::nullopt;
    }

    JobStore::Claim claim{job.getColumn(0).getString(), job.getColumn(1).getString(),
                          job.getColumn(2).getString(), {}};
    auto ending = query(db, "SELECT bytes FROM endings WHERE printer=?", claim.printer);
    if (ending.executeStep()) {
        claim.ending = ending.getColumn(0).getString();
    }
    return claim;
}

void create_schema(SQLite::Database& db) {
    SQLite::Transaction transaction(db);

    db.exec(R"(CREATE TABLE IF NOT EXISTS jobs(
        id INTEGER PRIMARY KEY AUTOINCREMENT, printer TEXT NOT NULL, kind TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'queued',
        created TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
        error TEXT NOT NULL DEFAULT '', payload BLOB, idempotency_key TEXT, request_hash TEXT,
        finished TEXT);
        CREATE INDEX IF NOT EXISTS fifo ON jobs(printer,status,id);
        CREATE UNIQUE INDEX IF NOT EXISTS idempotency ON jobs(idempotency_key)
            WHERE idempotency_key IS NOT NULL;
        CREATE TABLE IF NOT EXISTS printer_settings(printer TEXT PRIMARY KEY,
            paused INTEGER NOT NULL DEFAULT 0);
        CREATE TABLE IF NOT EXISTS endings(printer TEXT PRIMARY KEY, bytes BLOB NOT NULL))");

    // Databases of older versions lack the column.
    if (db.execAndGet("SELECT count(*) FROM pragma_table_info('jobs') WHERE name='finished'").getInt() == 0) {
        db.exec("ALTER TABLE jobs ADD COLUMN finished TEXT");
        db.exec("UPDATE jobs SET finished=" + now + " WHERE status NOT IN ('queued','printing')");
    }

    transaction.commit();
}
}

JobStore::JobStore(EventBus& bus)
    : db(data_dir + "/jobs.db", SQLite::OPEN_READWRITE | SQLite::OPEN_CREATE, open_timeout_ms),
      events(bus) {
    db.exec("PRAGMA locking_mode=EXCLUSIVE; PRAGMA journal_mode=WAL; PRAGMA secure_delete=ON");
    create_schema(db);
}

void JobStore::publish(const Job& job) {
    events.publish("job." + std::string(name(job.status)), job);
}

std::optional<JobStore::Claim> JobStore::interrupted() const {
    return read_claim(db, query(db, "SELECT id,printer,payload FROM jobs WHERE status='printing' LIMIT 1"));
}

void JobStore::reject_drawer_jobs(const std::string& printer) {
    query(db, "UPDATE jobs SET status='failed',payload=NULL,finished=" + now + ","
              "error='Not sent: this printer no longer has a cash drawer configured.' "
              "WHERE printer=? AND kind='drawer' AND status='queued'", printer).exec();
}

bool JobStore::paused(const std::string& printer) const {
    auto row = query(db, "SELECT paused FROM printer_settings WHERE printer=?", printer);
    return row.executeStep() && row.getColumn(0).getInt() != 0;
}

void JobStore::set_paused(const std::string& printer, const bool paused) {
    query(db, "INSERT INTO printer_settings(printer,paused) VALUES(?,?) "
              "ON CONFLICT(printer) DO UPDATE SET paused=excluded.paused",
          printer, paused).exec();
}

std::optional<Job> JobStore::get(const std::string& id) const {
    auto row = query(db, select_jobs + " WHERE id=?", id);
    return row.executeStep() ? std::make_optional(read_job(row)) : std::nullopt;
}

Job JobStore::read(const std::string& id) const {
    const auto job = get(id);
    if (!job) {
        throw std::runtime_error("Job " + id + " is missing from the spool");
    }
    return *job;
}

long long JobStore::queued(const std::string& printer) const {
    auto count = query(db, "SELECT count(*) FROM jobs WHERE printer=? AND status='queued'", printer);
    (void)count.executeStep();
    return count.getColumn(0).getInt64();
}

std::optional<Submission> JobStore::earlier_submission(const JobRequest& request) const {
    if (request.idempotency_key.empty()) {
        return std::nullopt;
    }

    auto earlier = query(db, "SELECT id,request_hash FROM jobs WHERE idempotency_key=?", request.idempotency_key);
    if (!earlier.executeStep()) {
        return std::nullopt;
    }

    using enum Submission::Outcome;
    const bool same = earlier.getColumn(1).getString() == request.fingerprint;
    return Submission{same ? replayed : conflict, read(earlier.getColumn(0).getString())};
}

void JobStore::prune_history() {
    query(db, "DELETE FROM jobs WHERE id IN (SELECT id FROM jobs WHERE payload IS NULL "
              "ORDER BY id DESC LIMIT -1 OFFSET ?) AND (idempotency_key IS NULL "
              "OR finished < strftime('%Y-%m-%dT%H:%M:%SZ','now',?))", history_kept, keys_kept).exec();
}

Job JobStore::insert(const std::string& printer, const JobRequest& request) {
    auto job = query(db, "INSERT INTO jobs(printer,kind,payload,idempotency_key,request_hash) "
                         "VALUES(?,?,?,?,?)", printer, request.kind);
    job.bind(3, request.bytes.data(), static_cast<int>(request.bytes.size()));
    bind_or_null(job, 4, request.idempotency_key);
    bind_or_null(job, 5, request.fingerprint);
    job.exec();
    return read(std::to_string(db.getLastInsertRowid()));
}

Submission JobStore::enqueue(const std::string& printer, const JobRequest& request) {
    using enum Submission::Outcome;
    SQLite::Transaction transaction(db);

    if (const auto earlier = earlier_submission(request)) {
        return *earlier;
    }
    if (queued(printer) >= max_queued) {
        return {full, std::nullopt};
    }

    prune_history();

    const auto job = insert(printer, request);
    transaction.commit();
    publish(job);

    return {created, job};
}

std::optional<Job> JobStore::cancel(const std::string& id) {
    SQLite::Transaction transaction(db);

    const bool changed = query(db, "UPDATE jobs SET status='cancelled',payload=NULL,finished=" + now +
                                       " WHERE id=? AND status='queued'", id).exec() > 0;
    auto job = get(id);
    transaction.commit();

    if (changed) {
        publish(*job);
    }
    return job;
}

std::vector<Job> JobStore::recent() const {
    auto rows = query(db, select_jobs + " WHERE status IN ('queued','printing') OR id IN "
                          "(SELECT id FROM jobs ORDER BY id DESC LIMIT ?) ORDER BY id DESC", jobs_listed);
    std::vector<Job> jobs;
    while (rows.executeStep()) {
        jobs.push_back(read_job(rows));
    }
    return jobs;
}

std::optional<JobStore::Claim> JobStore::claim(const std::string& printer) {
    auto claim = read_claim(db, query(db, "SELECT id,printer,payload FROM jobs WHERE printer=? "
                                          "AND status='queued' ORDER BY id LIMIT 1", printer));
    if (!claim) {
        return std::nullopt;
    }

    SQLite::Transaction transaction(db);
    if (query(db, "UPDATE jobs SET status='printing' WHERE id=? AND status='queued'",
              claim->id).exec() == 0) {
        return std::nullopt;
    }

    const auto job = read(claim->id);
    transaction.commit();
    publish(job);

    return claim;
}

void JobStore::save_ending(const std::string& printer, const std::string& ending) {
    if (ending.empty()) {
        query(db, "DELETE FROM endings WHERE printer=?", printer).exec();
        return;
    }

    auto row = query(db, "INSERT INTO endings(printer,bytes) VALUES(?,?) "
                         "ON CONFLICT(printer) DO UPDATE SET bytes=excluded.bytes", printer);
    row.bind(2, ending.data(), static_cast<int>(ending.size()));
    row.exec();
}

void JobStore::finish(const std::string& id, const JobStatus status, const std::string& error,
                      const std::string& ending) {
    SQLite::Transaction transaction(db);
    query(db, "UPDATE jobs SET status=?,error=?,payload=NULL,finished=" + now + " WHERE id=?",
          std::string(name(status)), error, id).exec();
    const auto job = read(id);
    save_ending(job.printer, ending);
    transaction.commit();
    publish(job);
}
