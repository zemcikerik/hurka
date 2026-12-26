# Húrka Tlačič

<img src="logo.png" alt="Hurka logo" width="160">

Húrka Tlačič is a small HTTP print server for ESC/POS receipt printers on Linux. It accepts jobs over a JSON API and stores them in an SQLite-backed queue.

## Quick start

### Docker Compose

To use the published image, replace `build: .` in `compose.yaml` with:

```yaml
image: ghcr.io/zemcikerik/hurka-tlacic
```

Otherwise, the image is built from source. Start it with:

```sh
# group that owns the printer device (default: 7)
export PRINTER_GID=$(stat -c %g /dev/usb/lp0)
docker compose up --build -d
```

This uses `config/printers.yaml`, passes through `/dev/usb/lp0`, publishes the API on `127.0.0.1:8080`, and keeps the queue in the `data` folder.

The container runs as user 10001, so make it the owner of the folder first with `sudo chown 10001:10001 data`.

### From source

Requires CMake 3.25+, a C++20 compiler and Python 3. Other dependencies are downloaded by CMake.

```sh
cmake -S . -B build
cmake --build build -j
./build/hurka config/demo.yaml
```

### Print something

```sh
curl http://localhost:8080/api/printers/counter/jobs \
  -H 'Content-Type: application/json' \
  -d '{"text": "Hello\nTotal: 4.20"}'
```

## Configuration

### Command line

```
hurka [--listen ADDRESS] [CONFIG]
```

| Argument | Default | Description |
| --- | --- | --- |
| `--listen ADDRESS` | `127.0.0.1` | Address to listen on. The Docker image uses `0.0.0.0`. |
| `CONFIG` | `config/printers.yaml` | Path to the configuration file. |

State is kept in `data/` under the working directory. Only one instance can use it at a time.

### Configuration file

All fields are required, and unknown fields are rejected. Restart Hurka to apply changes.

| Field | Value | Description |
| --- | --- | --- |
| `port` | 1-65535 | HTTP port. |
| `printers` | 1-32 entries | List of printers. |

Each printer has:

| Field | Value | Description |
| --- | --- | --- |
| `id` | `[a-z][a-z0-9_-]{0,31}` | Unique name used in API paths. |
| `device` | `usblp:/dev/...` or `capture` | A USB printer device, or a virtual printer that appends its output to `data/<id>.bin`. A physical device can be used only once. |
| `feed_lines` | 0-10 | Blank lines added after each text job. Also used after a cancelled or interrupted job. |
| `initialize` | `true` / `false` | Send the ESC/POS reset command (`ESC @`) before each text job. |
| `characters_per_line` | 1-255 | Line width in characters. Informational: reported by the API, but text is not wrapped. |
| `dots_per_line` | 1-2048 | Line width in dots. Informational: reported by the API, but images are not scaled. |
| `cash_drawer` | `true` / `false` | Allow opening a cash drawer connected to the printer. |

### Examples

One USB printer with a cash drawer:

```yaml
port: 8080
printers:
  - id: counter
    device: usblp:/dev/usb/lp0
    characters_per_line: 32
    dots_per_line: 384
    feed_lines: 3
    initialize: true
    cash_drawer: true
```

A USB printer and a virtual one for testing:

```yaml
port: 8080
printers:
  - id: kitchen
    device: usblp:/dev/usb/lp1
    characters_per_line: 48
    dots_per_line: 576
    feed_lines: 5
    initialize: false
    cash_drawer: false

  - id: test
    device: capture
    characters_per_line: 32
    dots_per_line: 384
    feed_lines: 3
    initialize: false
    cash_drawer: false
```

With Docker, each additional device should be listed under `devices` in `compose.yaml`.

With several USB printers, use udev rules to give each one a fixed device name, as `/dev/usb/lp*` numbers can change after reconnecting.

## Reverse proxy

To make Hurka reachable from other machines, a reverse proxy such as NGINX is recommended.

Minimal NGINX configuration, saved as `/etc/nginx/conf.d/hurka.conf`:

```nginx
server {
    listen 80;
    server_name print.example.com;

    # host header, CORS and authentication go here

    location /api/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Authorization "";
        proxy_read_timeout 90s;
        client_max_body_size 64m;           # Hurka's request limit
    }
}
```

Configure TLS as well, since credentials and print jobs are otherwise sent in plain text.

The examples below are independent. Add the ones you need to the `server` block, in the order shown.

### Host header

Hurka doesn't check the `Host` header. Rejecting unexpected names protects against DNS rebinding, where a website points its own domain at your proxy:

```nginx
if ($host != "print.example.com") {
    return 421;
}
```

### CORS

Needed only if a web page on another origin calls the API from the browser:

```nginx
add_header Access-Control-Allow-Origin   "https://app.example.com" always;
add_header Access-Control-Allow-Methods  "GET, POST, DELETE" always;
add_header Access-Control-Allow-Headers  "Authorization, Content-Type, Idempotency-Key, Last-Event-ID" always;
add_header Access-Control-Expose-Headers "Location, Idempotent-Replayed, Retry-After" always;
add_header Access-Control-Max-Age        3600 always;

# preflight requests carry no credentials, so answer them before authentication
if ($request_method = OPTIONS) {
    return 204;
}
```

### Basic authentication

```nginx
auth_basic           "Hurka";
auth_basic_user_file /etc/nginx/hurka.htpasswd;
```

Create the password file with `htpasswd -c /etc/nginx/hurka.htpasswd USER`, and make sure NGINX can read it.

```sh
curl -u USER https://print.example.com/api/printers
```

### Bearer authentication

Use this instead of Basic authentication. Generate a token with `openssl rand -hex 32` and add this above the `server` block:

```nginx
map $http_authorization $hurka_authorized {
    default                0;
    "~^Bearer YOUR_TOKEN$" 1;
}
```

Then add this inside it:

```nginx
if ($hurka_authorized = 0) {
    return 401;
}
```

The configuration file contains the token, so restrict who can read it.

```sh
curl -H 'Authorization: Bearer YOUR_TOKEN' https://print.example.com/api/printers
```

## API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/printers` | List printers and their state |
| `GET` | `/api/printers/{id}` | Get one printer |
| `POST` | `/api/printers/{id}/jobs` | Print text or raw bytes |
| `POST` | `/api/printers/{id}/control/feed` | Feed paper |
| `POST` | `/api/printers/{id}/control/drawer` | Open the cash drawer |
| `POST` | `/api/printers/{id}/control/pause` | Pause printing |
| `POST` | `/api/printers/{id}/control/resume` | Resume printing |
| `GET` | `/api/jobs` | List recent jobs |
| `GET` | `/api/jobs/{id}` | Get one job, optionally waiting for it to finish |
| `DELETE` | `/api/jobs/{id}` | Cancel a job |
| `GET` | `/api/events` | Stream live updates (SSE) |

`POST` requests need `Content-Type: application/json`, even with an empty body. Only `/jobs` also accepts `application/octet-stream`. This stops other websites from triggering actions through a visitor's browser.

### Printers

`GET /api/printers` returns an array. `GET /api/printers/{id}` returns one object:

```json
{
  "id": "counter",
  "device": "usblp:/dev/usb/lp0",
  "initialize": false,
  "feed_lines": 3,
  "characters_per_line": 32,
  "dots_per_line": 384,
  "cash_drawer": false,
  "status": "ready",
  "error": "",
  "paused": false,
  "queued": 0
}
```

| `status` | Meaning |
| --- | --- |
| `checking` | Starting up |
| `ready` | Device available |
| `printing` | Printing a job |
| `stalled` | The device stopped accepting data, check paper and cover |
| `offline` | The device cannot be opened, retried every 2 seconds |
| `error` | The last job failed, or a database error occurred, Hurka continues after a delay |

### Print

`POST /api/printers/{id}/jobs`

Text must be printable ASCII and line feeds (`\n`):

```sh
curl http://localhost:8080/api/printers/counter/jobs \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: order-1042' \
  -d '{"text": "Hello\nTotal: 4.20"}'
```

Raw bytes, such as ESC/POS commands, are sent to the printer unchanged:

```sh
curl http://localhost:8080/api/printers/counter/jobs \
  -H 'Content-Type: application/octet-stream' \
  --data-binary @receipt.bin
```

The response is `202 Accepted` with the job and a `Location` header:

```json
{
  "id": "1",
  "printer": "counter",
  "kind": "text",
  "status": "queued",
  "created_at": "2026-12-24T21:54:00Z",
  "error": "",
  "idempotency_key": "order-1042"
}
```

- `kind` is `text`, `raw`, `feed` or `drawer`.
- `status` is `queued`, `printing`, `completed`, `failed` or `cancelled`.
- `completed` means the device accepted all data, not that the paper came out.
- Failed jobs are not retried automatically, as they may be partly printed.

Each printer can have up to 100 queued jobs. The request body limit is 64 MiB.

#### Idempotency

The print, feed and drawer endpoints accept an optional `Idempotency-Key` header (1-255 visible ASCII characters), which makes it safe to retry a request:

- Same key, same request: returns the original job with `200` and `Idempotent-Replayed: true`.
- Same key, different request or printer: returns `422` with the original job in `job`.

Keys are kept for at least 24 hours after the job finishes.

### Controls

Feed and drawer requests are queued as jobs and return the same response as printing. Fields must be integers and can be omitted.

| Endpoint | Field | Default | Range |
| --- | --- | --- | --- |
| `control/feed` | `lines` | 3 | 1-50 |
| `control/drawer` | `pin` | 2 | 2 or 5 |
| `control/drawer` | `pulse_ms` | 100 | 2-510 |

```sh
curl http://localhost:8080/api/printers/counter/control/feed \
  -H 'Content-Type: application/json' -d '{"lines": 5}'

curl http://localhost:8080/api/printers/counter/control/drawer \
  -H 'Content-Type: application/json' -d '{"pin": 2, "pulse_ms": 100}'
```

The drawer endpoint returns `409` unless the printer has `cash_drawer: true`.

`control/pause` and `control/resume` take no fields and return the printer. A paused printer finishes its current job and still accepts new ones into the queue.

```sh
curl -X POST http://localhost:8080/api/printers/counter/control/pause \
  -H 'Content-Type: application/json'
```

### Jobs

`GET /api/jobs` returns the latest 100 jobs and any older unfinished ones, newest first. About 1000 finished jobs are kept in total.

`GET /api/jobs/{id}?wait=30` waits up to the given number of seconds (1-60) for the job to finish, then returns it in its current state.

`DELETE /api/jobs/{id}` cancels a job:

- `200`: the job was cancelled before printing, or had already been cancelled.
- `202`: the job is printing and will be stopped, some of it may already be on paper.
- `409`: the job has already completed or failed.

### Events

`GET /api/events` is a [Server-Sent Events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events) stream:

```sh
curl -N http://localhost:8080/api/events
```

| Event | `type` in data | Data |
| --- | --- | --- |
| `sync` | `sync` | `printers`: state of all printers |
| `job` | `job.<status>` | `job`: the changed job |
| `printer` | `printer.<status>`, `printer.paused`, `printer.resumed` | `printer`: the changed printer |

```
id: 1798149239016159
event: job
data: {"id":"1798149239016159","type":"job.queued","time":"2026-12-24T21:54:00.123Z","job":{...}}
```

The stream starts with `sync`. A client that reconnects with `Last-Event-ID` receives the events it missed, or a new `sync` if they are no longer available.

### Errors

Errors are returned as `{"error": "message"}`.

| Status | Meaning |
| --- | --- |
| `400` | Invalid request |
| `404` | Unknown printer, job or path |
| `409` | No cash drawer configured, or the job has already finished |
| `413` | Body too large (64 MiB for printing, 64 KiB for controls) |
| `415` | Wrong `Content-Type` |
| `422` | `Idempotency-Key` reused for a different request |
| `429` | Printer queue full |
| `500` | Internal error, see the server log |
| `503` | Server busy, or more than 16 event streams and job waits open. Retry after `Retry-After` seconds |
