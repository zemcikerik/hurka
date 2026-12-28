# Húrka Špión

<img src="icon.png" alt="Hurka Spion icon" width="160">

Húrka Špión is a web app for watching the printers and queues of [Húrka Tlačič](../../../hurka-tlacic/README.md) and editing its YAML configuration.

## Quick start

### Development

Run in the root folder of the [monorepo](../../README.md), with Tlačič running:

```sh
npm ci
HURKA_API_TARGET=http://127.0.0.1:8080 npm run dev -w hurka-spion
```

The app is then on `http://localhost:5174`.

### Docker

Run the published image:

```sh
docker run -d -p 127.0.0.1:8082:8080 ghcr.io/zemcikerik/hurka-spion
```

Or build it in the root folder of the monorepo:

```sh
docker build --build-arg APP=hurka-spion -t hurka-spion .
docker run -d -p 127.0.0.1:8082:8080 hurka-spion
```

By default, the image only serves the page. See the monorepo README for [connecting it to Tlačič](../../README.md#connection).

## Printers

Shows the state, settings, queue and finished jobs of each printer. Changes appear right away through the event stream of Tlačič, or within a few seconds if it is not available.

| Action             | Description                                                                  |
| ------------------ | ---------------------------------------------------------------------------- |
| Pause, Resume      | A paused printer finishes its current job and keeps the others in the queue. |
| Feed paper         | Queue a paper feed.                                                          |
| Open drawer        | Queue opening the cash drawer. Shown only with `cash_drawer: true`.          |
| Cancel a job       | A job that is being printed is stopped, some of it may already be on paper.  |
| Edit configuration | Go to the printer in the configuration editor.                               |

Feeding paper and opening the drawer use an `Idempotency-Key`. If the response is lost, pressing the button again reuses the key, so the action is not repeated. This lasts until the page is reloaded.

## Configuration

Tlačič reads its configuration file only at startup and does not provide it through the API. Špión therefore edits a copy:

1. Open your `printers.yaml`, or start from the running printers or an example.
2. Edit it using the fields or as YAML text. Both stay in sync, and the fields keep comments in the file.
3. Check the reported problems and the comparison with the running printers.
4. Download the file, replace the one used by Tlačič and restart Tlačič.

The file is not uploaded anywhere. The draft is kept in the browser's local storage until the file is closed.

- Files can have up to 256 KiB and must be in UTF-8.
- Tlačič reports only its printers, so a file started from them has the default address and port, and no logins, allowed hosts or allowed origins. Add yours before using it, as Tlačič is otherwise open to everyone who can reach it.
- Passwords are kept as bcrypt hashes and tokens as SHA-256 hashes. Špión can generate both and hash them in the browser. The secret is shown only until you close it and is not part of the draft or the file, so copy it before that.
- Jobs waiting on a removed printer stay unprinted until its `id` is back in the configuration.

The fields and their limits are described in the [Tlačič README](../../../hurka-tlacic/README.md#configuration-file).

## Development

Scripts are run with `-w hurka-spion` in the root folder:

| Command           | Description                       |
| ----------------- | --------------------------------- |
| `npm run dev`     | Start the development server      |
| `npm run build`   | Check types and build into `dist` |
| `npm run preview` | Serve the build                   |
