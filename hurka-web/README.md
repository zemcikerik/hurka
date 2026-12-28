# Húrka Web

<img src="logo.png" alt="Húrka Web" width="240">

Húrka Web is the monorepo of the web apps for [Húrka Tlačič](../hurka-tlacic/README.md), the HTTP print server for ESC/POS receipt printers. The apps are static pages that call the Tlačič API from the browser.

| App                                                 | Description                                                                |
| --------------------------------------------------- | -------------------------------------------------------------------------- |
| [Húrka Ochutnávač](apps/hurka-ochutnavac/README.md) | Print text, images and Markdown                                            |
| [Húrka Špión](apps/hurka-spion/README.md)           | Watch and control printers and their queues, edit the Tlačič configuration |

| Package                                             | Description                                              |
| --------------------------------------------------- | -------------------------------------------------------- |
| [hurka-uniforma](packages/hurka-uniforma/README.md) | Design system, Tlačič API client and connection handling |
| [hurka-skrinka](packages/hurka-skrinka/README.md)   | Lint, TypeScript, Svelte and Vite setup                  |

## Quick start

### Development

Requires Node.js 26+ and a running Tlačič.

```sh
npm ci
HURKA_API_TARGET=http://127.0.0.1:8080 npm run dev
```

This serves Ochutnávač on `http://localhost:5173` and Špión on `http://localhost:5174`. Both pass `/api` on to `HURKA_API_TARGET`. To start only one app, add `-w hurka-spion` to `npm run dev`.

To try the apps without a printer, run Tlačič with its `config/demo.yaml`. In the connection settings of the apps, choose Basic authentication with the user `hurka` and password `hurka`.

### Docker

Each app has its own published image:

```sh
docker run -d -p 127.0.0.1:8081:8080 ghcr.io/zemcikerik/hurka-ochutnavac
docker run -d -p 127.0.0.1:8082:8080 ghcr.io/zemcikerik/hurka-spion
```

To build the images yourself, choose the app by the `APP` build argument:

```sh
docker build --build-arg APP=hurka-ochutnavac -t hurka-ochutnavac .
docker build --build-arg APP=hurka-spion -t hurka-spion .

docker run -d -p 127.0.0.1:8081:8080 hurka-ochutnavac
docker run -d -p 127.0.0.1:8082:8080 hurka-spion
```

By default, the images only serve the pages, without passing `/api` on to Tlačič. Either set up a [preset connection](#preset-connection), or see [Another origin](#another-origin) for connecting them from the browser.

## Configuration

### Environment variables

| Variable               | Used by          | Default                 | Description                                                                                                                               |
| ---------------------- | ---------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `HURKA_TLACIC_ORIGINS` | Docker image     | empty, any origin       | Origins the app may call besides its own, separated by spaces. Sets `connect-src` of the CSP. With a preset connection, empty means none. |
| `HURKA_API_TARGET`     | `dev`, `preview` | `http://127.0.0.1:8088` | Address that `/api` is passed on to. Tlačič itself listens on port 8080 by default.                                                       |

Origins in `HURKA_TLACIC_ORIGINS` are written as `scheme://host[:port]`, without a path or trailing slash. IPv6 addresses are not supported. The container does not start with an invalid value.

The variables of the [preset connection](#preset-connection) are used by the Docker image and `dev`:

| Variable                     | Default | Description                                                                                                              |
| ---------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------ |
| `HURKA_TLACIC_URL`           | empty   | Tlačič that `/api` is passed on to, written like the origins above.                                                      |
| `HURKA_TLACIC_USERNAME`      | empty   | User for Basic authentication, together with the password.                                                               |
| `HURKA_TLACIC_PASSWORD`      | empty   | Password for Basic authentication.                                                                                       |
| `HURKA_TLACIC_PASSWORD_FILE` | empty   | File with the password, such as a Docker secret, instead of `HURKA_TLACIC_PASSWORD`. Line breaks at its end are ignored. |
| `HURKA_TLACIC_TOKEN`         | empty   | Token for Bearer authentication, instead of the user. Letters, digits and `-._~+/=` only.                                |

### Preset connection

An app can be set up for a single Tlačič, so that its users do not have to enter the address:

| Set variables                | Address  | Login    | Connection settings in the app |
| ---------------------------- | -------- | -------- | ------------------------------ |
| None                         | By users | By users | Everything                     |
| `HURKA_TLACIC_URL`           | Preset   | By users | Only authentication            |
| `HURKA_TLACIC_URL` and login | Preset   | Preset   | Not shown                      |

```sh
docker run -d -p 127.0.0.1:8081:8080 \
  -e HURKA_TLACIC_URL=https://print.example.com \
  -e HURKA_TLACIC_USERNAME=hurka \
  -e HURKA_TLACIC_PASSWORD \
  ghcr.io/zemcikerik/hurka-ochutnavac
```

The server of the app passes the requests on, so Tlačič does not have to be reachable from the browser and needs no CORS. A preset login is added on the server and never sent to the browser.

> [!WARNING]
> With a preset login, everyone who can open the app can use Tlačič without logging in. Make the app reachable only by people who may do so.

- The container does not start if the values are invalid or the host name of Tlačič cannot be resolved. The name is resolved only at startup, so restart the app if the IP address of Tlačič changes.
- With `http://`, Tlačič gets the host name the app was opened on and [has to allow it](../hurka-tlacic/README.md#host-names), so a proxy in front of the app must pass on the original `Host` header. With `https://`, this name is not checked. If a login is preset too, put the app behind a proxy that answers only to its own name.
- A proxy in front of the app can use Basic authentication only if the login to Tlačič is preset.
- For an `https://` address with a private CA, mount a bundle with the CA over `/etc/ssl/certs/ca-certificates.crt`.
- A proxy that serves the app from a folder, such as `/admin/`, has to pass `/admin/api/` on to it too, and accept bodies of up to 64 MiB there.

### Connection

The connection settings are opened from the header of an app and kept in the browser. Apps on the same origin share them. If only the address is [preset](#preset-connection), the login is shared by apps with the same `HURKA_TLACIC_URL`.

| Setting          | Default          | Description                                                                             |
| ---------------- | ---------------- | --------------------------------------------------------------------------------------- |
| Backend URL      | empty            | Address of Tlačič. Empty means `/api` on the origin the app is served from.             |
| Authentication   | none             | None, Basic or Bearer, as [set up in Tlačič](../hurka-tlacic/README.md#authentication). |
| Keep credentials | this browser tab | Until the tab is closed, or remembered on the device.                                   |

Use HTTPS with Basic and Bearer anywhere except localhost, as credentials are otherwise sent in plain text.

### Another origin

When Tlačič is on another origin than the app:

1. Enter its address as the backend URL in the app.
2. Add the app's origin to `allowed_origins` of Tlačič, see [CORS](../hurka-tlacic/README.md#cors).
3. If `HURKA_TLACIC_ORIGINS` is set, include the origin of Tlačič in it.

## Development

The repository uses npm workspaces and [Vite+](https://viteplus.dev) (`vp`). Run these in the root folder:

| Command             | Description                                              |
| ------------------- | -------------------------------------------------------- |
| `npm run dev`       | Start the development servers of all apps                |
| `npm run build`     | Check types and build all apps into their `dist` folders |
| `npm run bundle`    | Build without checking types                             |
| `npm run typecheck` | Check types                                              |
| `npm run lint`      | Run Oxlint                                               |
| `npm run format`    | Format all files, `format:check` only checks them        |
| `npm run check`     | Check formatting, lint and types, and bundle             |

Add `-w NAME` to run a script of a single app or package, such as `npm run build -w hurka-spion`.
