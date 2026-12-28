# Húrka

<img src="hurka.png" alt="Húrka Logo" width="80">

Húrka prints on ESC/POS receipt printers over HTTP. It consists of a print server for Linux and web apps for printing and for managing the printers.

| Project                                                       | Description                                                                    |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| [Húrka Tlačič](hurka-tlacic/README.md)                        | Print server with a JSON API and a job queue, written in C++                   |
| [Húrka Web](hurka-web/README.md)                              | Monorepo of the web apps, written in TypeScript and Svelte                     |
| [Húrka Ochutnávač](hurka-web/apps/hurka-ochutnavac/README.md) | Web app for printing text, images, Markdown, barcodes and QR codes             |
| [Húrka Špión](hurka-web/apps/hurka-spion/README.md)           | Web app for watching printers and queues, and editing the Tlačič configuration |

## Quick start

This runs everything with two virtual printers for testing purposes. Docker on Linux and Node.js 26+ is required.

Start Tlačič from the published image, in the root folder of the repository:

```sh
docker run --rm --network host \
  -v "$PWD/hurka-tlacic/config/demo.yaml:/app/config/printers.yaml:ro" \
  ghcr.io/zemcikerik/hurka-tlacic
```

Or build it yourself:

```sh
docker build -t hurka-tlacic hurka-tlacic
docker run --rm --network host \
  -v "$PWD/hurka-tlacic/config/demo.yaml:/app/config/printers.yaml:ro" \
  hurka-tlacic
```

In another terminal, start the web apps:

```sh
cd hurka-web
npm ci
HURKA_API_TARGET=http://127.0.0.1:8080 npm run dev
```

Ochutnávač is then on `http://localhost:5173` and Špión on `http://localhost:5174`. In the connection settings of either app, choose Basic authentication with the user `hurka` and password `hurka`.

## Deployment

The [example deployment](example/README.md) runs all three images with Docker Compose behind one NGINX proxy, with everything on the same port and a login required. Use it as a starting point, or set up the parts yourself as described below.

Published Docker images for amd64 and arm64 can be used:
- `ghcr.io/zemcikerik/hurka-tlacic`
- `ghcr.io/zemcikerik/hurka-ochutnavac`
- `ghcr.io/zemcikerik/hurka-spion`

1. Run Tlačič with your printers, see its [quick start](hurka-tlacic/README.md#quick-start) and [configuration](hurka-tlacic/README.md#configuration).
2. Run the [Docker images](hurka-web/README.md#docker) of the web apps you need.
3. [Connect](hurka-web/README.md#connection) the apps to Tlačič, or [preset the connection](hurka-web/README.md#preset-connection) by environment variables.

Tlačič accepts requests from everyone who can reach it by default. Before making it reachable from other machines, set up [authentication](hurka-tlacic/README.md#authentication) and TLS in a [reverse proxy](hurka-tlacic/README.md#reverse-proxy). The example deployment does not include TLS configuration.
