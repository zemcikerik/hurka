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

This uses `config/docker.yaml`, passes through `/dev/usb/lp0`, publishes the API on `127.0.0.1:8080`, and keeps the queue in the `data` folder.

The container runs as user 10001, so make it the owner of the folder first with `sudo chown 10001:10001 data`.

### From source

Requires CMake 3.25+, a C++20 compiler and Python 3. Other dependencies are downloaded by CMake.

```sh
cmake -S . -B build
cmake --build build -j
./build/hurka config/demo.yaml
```

The demo configuration has two virtual printers and an example of all [access](#access) settings. Log in as `hurka` with the password `hurka`, or with the token `demo-token`.

### Print something

The login is needed only with the demo configuration:

```sh
curl -u hurka:hurka http://localhost:8080/api/printers/counter/jobs \
  -H 'Content-Type: application/json' \
  -d '{"text": "Riviera\nNebicko v papuli: 4.50"}'
```

## Configuration

### Command line

```
hurka [CONFIG]
```

`CONFIG` is the path to the configuration file, `config/printers.yaml` by default.

State is kept in `data/` under the working directory. Only one instance can use it at a time.

### Configuration file

Unknown fields are rejected. Restart Hurka to apply changes.

| Field | Value | Description |
| --- | --- | --- |
| `listen` | IP address | Address to listen on. `127.0.0.1` accepts only connections from the same machine, `0.0.0.0` from anywhere. In Docker it must be `0.0.0.0`. |
| `port` | 1-65535 | HTTP port. |
| `printers` | 1-32 entries | List of printers. |
| `allowed_hosts` | list, optional | Names Hurka can be opened on, see [Host names](#host-names). |
| `allowed_origins` | list, optional | Web pages that can call the API from a browser, see [CORS](#cors). |
| `users`, `tokens_sha256` | lists, optional | Logins, see [Authentication](#authentication). |

The fields of a printer are required unless marked optional:

| Field | Value | Description |
| --- | --- | --- |
| `id` | `[a-z][a-z0-9_-]{0,31}` | Unique name used in API paths. |
| `device` | `usblp:/dev/...`, `tcp:IP:PORT` or `capture` | A USB printer device, a [network printer](#network-printers), or a virtual printer that appends its output to `data/<id>.bin`. A physical device can be used only once. |
| `feed_lines` | 0-10 | Blank lines added after each text job. Also used after a cancelled or interrupted job. |
| `initialize` | `true` / `false` | Send the ESC/POS reset command (`ESC @`) before each text job. |
| `characters_per_line` | 1-255 | Line width in characters. Informational: reported by the API, but text is not wrapped. |
| `dots_per_line` | 1-2048 | Line width in dots. Informational: reported by the API, but images are not scaled. |
| `cash_drawer` | `true` / `false` | Allow opening a cash drawer connected to the printer. |
| `cancel_kanji` | `true` / `false`, optional | Turn off [Chinese or Japanese mode](#chinese-and-japanese-mode) before text in a code page, `false` if not set. |
| `code_page` | name, optional | Default [code page](#code-pages) of text jobs, `ascii` if not set. |
| `code_pages` | up to 32 entries, optional | [Code pages](#code-pages) that the printer supports besides ASCII. |

### Examples

One USB printer with a cash drawer:

```yaml
listen: 127.0.0.1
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
listen: 127.0.0.1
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

An 80 mm network printer:

```yaml
listen: 127.0.0.1
port: 8080
printers:
  - id: bar
    device: tcp:192.168.1.50:9100
    characters_per_line: 48
    dots_per_line: 576
    feed_lines: 5
    initialize: true
    cash_drawer: false
```

With Docker, each additional USB device should be listed under `devices` in `compose.yaml`.

With several USB printers, use udev rules to give each one a fixed device name, as `/dev/usb/lp*` numbers can change after reconnecting.

### Code pages

Printer fonts have 256 characters at a time. The first half is ASCII, the second depends on the selected code page.

To print other characters, list the code pages that the printer supports. Most printers print them with their numbers on the self-test page:

```yaml
printers:
  - id: bar
    device: tcp:192.168.1.50:9100
    characters_per_line: 48
    dots_per_line: 576
    feed_lines: 5
    initialize: true
    cash_drawer: false
    code_page: cp852
    code_pages:
      - name: cp852
        number: 18
        description: Central Europe
      - name: cp858
        number: 19
        description: Western Europe with €
```

| Field | Value | Description |
| --- | --- | --- |
| `name` | lowercase name, such as `cp852`, `cp1250` or `iso-8859-2` | Any encoding known to the system (`iconv -l`) that adds single-byte characters to ASCII. |
| `number` | 0-255 | Number that selects the code page on this printer (`ESC t`). It differs between printers. |
| `description` | text, optional | Shown when choosing a code page in client apps. |

`code_page` must be `ascii` or a name from the list.

#### Chinese and Japanese mode

Some printers start in a mode where two bytes make one Chinese or Japanese character. Letters with diacritics then print as Chinese characters, together with the letter after them. If this happens, set `cancel_kanji: true`.

Leave it out on other printers, as those that do not know the command (`FS .`) can print a dot. The mode stays off after the job, so `raw` jobs with Chinese or Japanese text should turn it on themselves with `FS &`.

### Network printers

Printers that accept raw ESC/POS data over TCP are supported, usually on port 9100. Only IPv4 addresses can be used, not host names. If the printer gets its address from DHCP, reserve it in the DHCP server, as Hurka cannot find the printer after the address changes. Many printers show their address on the self-test page.

Hurka keeps the connection open, and some printers do not accept another one until it is closed. An idle printer that is turned off or unplugged is reported as `offline` within about 10 seconds.

Network printers usually have no login or encryption, so anyone who can reach them can print without Hurka. Keep them on a trusted network.

In Docker, network printers don't need `devices` and `group_add` in `compose.yaml`.

## Access

Without any of the settings below, everyone who can connect to Hurka can use it. Set up [authentication](#authentication) and [TLS](#reverse-proxy) before making it reachable from other machines.

### Host names

To protect against DNS rebinding, where a website points its own domain at your server, Hurka answers `421` when it is opened on a name it doesn't expect. IP addresses and names without a dot, such as `localhost`, are always accepted.

```yaml
allowed_hosts:
  - print.example.com
  - printers.home.arpa
```

Names are written without a scheme or port. Each one is matched exactly, ignoring case, so subdomains must be listed too.

### CORS

Needed only if a web page on another origin calls the API from the browser:

```yaml
allowed_origins:
  - https://app.example.com
  - http://localhost:5173
```

Origins are written as `scheme://host[:port]`, without a path or trailing slash.

### Authentication

Once there is at least one user or token, every request needs to log in as one of them:

```yaml
# Basic authentication
users:
  - name: hurka
    password_bcrypt: $2y$10$...

# Bearer authentication
tokens_sha256:
  - 0000000000000000000000000000000000000000000000000000000000000000
```

The file contains only hashes. They can be generated in the configuration editor of [Špión](../hurka-web/apps/hurka-spion/README.md#configuration), or from the command line. Generate a password and its bcrypt hash with:

```sh
SECRET=$(openssl rand -hex 32)
echo "$SECRET"
printf %s "$SECRET" | docker run --rm -i httpd:alpine htpasswd -niBC 10 "" | tr -d ':\n'
```

`htpasswd` can also be installed, for example from the `apache2-utils` package. Passwords can have up to 72 bytes, and longer ones are rejected. The maximum allowed bcrypt cost is 14.

Generate a token and its SHA-256 hash with:

```sh
SECRET=$(openssl rand -hex 32)
echo "$SECRET"
printf %s "$SECRET" | sha256sum
```

Use generated tokens only. A short or reused one could be guessed from its hash by anyone who can read the file, much faster than a password.

```sh
curl -u hurka:PASSWORD http://localhost:8080/api/printers
curl -H 'Authorization: Bearer TOKEN' http://localhost:8080/api/printers
```

## Reverse proxy

Hurka doesn't support TLS, so passwords, tokens and print jobs are sent in plain text. To use it from other machines, put a reverse proxy such as NGINX with TLS in front of it.

NGINX configuration, saved as `/etc/nginx/conf.d/hurka.conf`:

```nginx
server {
    listen 443 ssl;
    server_name print.example.com;

    ssl_certificate     /etc/nginx/print.example.com.crt;
    ssl_certificate_key /etc/nginx/print.example.com.key;

    location /api/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;        # checked by allowed_hosts
        proxy_read_timeout 90s;
        client_max_body_size 64m;           # Hurka's request limit
    }
}
```

Add the `server_name` to [`allowed_hosts`](#host-names), and keep `listen` at `127.0.0.1` if the proxy runs on the same machine. The host check, CORS and authentication are done by Hurka, so the proxy should not add its own.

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

`POST` requests need `Content-Type: application/json`, even with an empty body. Only `/jobs` also accepts `application/octet-stream`. Together with the [host name check](#host-names), this stops other websites from triggering actions through a visitor's browser.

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
  "cancel_kanji": false,
  "code_page": "ascii",
  "code_pages": [
    {
      "name": "cp852",
      "number": 18,
      "description": "Central Europe",
      "characters": "ÇüéâäůćçłëŐőîŹÄĆ..."
    }
  ],
  "status": "ready",
  "error": "",
  "paused": false,
  "queued": 0
}
```

`characters` are the 128 characters of the bytes 0x80-0xFF, with U+FFFD for undefined ones.

| `status` | Meaning |
| --- | --- |
| `checking` | Starting up |
| `ready` | Device available |
| `printing` | Printing a job |
| `stalled` | The device stopped accepting data, check paper, cover and connection |
| `offline` | The device cannot be opened or connected to, retried every 2 seconds |
| `error` | The last job failed, or a database error occurred, Hurka continues after a delay |

### Print

`POST /api/printers/{id}/jobs`

Text can have line feeds (`\n`) and the printable characters of the default [code page](#code-pages) of the printer, which is ASCII unless configured:

```sh
curl http://localhost:8080/api/printers/counter/jobs \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: order-1042' \
  -d '{"text": "Riviera\nNebicko v papuli: 4.50"}'
```

Use `code_page` to choose `ascii` or another of the `code_pages` of the printer for the job. Text with characters that are not in the code page is rejected with `400`:

```sh
curl http://localhost:8080/api/printers/counter/jobs \
  -H 'Content-Type: application/json' \
  -d '{"text": "Nebíčko v papuľi: 4.50", "code_page": "cp852"}'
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

Feed and drawer requests are queued as jobs, return the same response as printing and accept an [`Idempotency-Key`](#idempotency). Fields must be integers and can be omitted.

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
| `401` | Login missing or wrong, see [Authentication](#authentication) |
| `403` | Origin not allowed, see [CORS](#cors) |
| `404` | Unknown printer, job or path |
| `409` | No cash drawer configured, or the job has already finished |
| `413` | Body too large (64 MiB for printing, 64 KiB for controls) |
| `415` | Wrong `Content-Type` |
| `421` | Host name not allowed, see [Host names](#host-names) |
| `422` | `Idempotency-Key` reused for a different request |
| `429` | Printer queue full |
| `500` | Internal error, see the server log |
| `503` | Server busy, or more than 16 event streams and job waits open. Retry after `Retry-After` seconds |
