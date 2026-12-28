# Example deployment

This runs all of [Húrka](../README.md) with Docker Compose, using the published images, with NGINX proxy.

| Path     | Service                                                          |
| -------- | ---------------------------------------------------------------- |
| `/`      | [Húrka Ochutnávač](../hurka-web/apps/hurka-ochutnavac/README.md) |
| `/admin` | [Húrka Špión](../hurka-web/apps/hurka-spion/README.md)           |
| `/api`   | [Húrka Tlačič](../hurka-tlacic/README.md)                        |

The apps find Tlačič on their own, as `/api` is on the same origin, so no backend URL or CORS is needed. Tlačič checks the login and host name of every `/api` request. The apps themselves are only static pages and open without a password.

## Quick start

Run everything in this folder.

1. Make the user 10001, which the container of Tlačič runs as, the owner of its data folder:

   ```sh
   sudo chown 10001:10001 ../hurka-tlacic/data
   ```

2. Choose a password of up to 72 bytes for the user `hurka`. This asks for it and prints `hurka:HASH`:

   ```sh
   docker run --rm -it httpd:alpine htpasswd -nBC 10 hurka
   ```

3. In `printers.yaml`, replace `REPLACE_WITH_BCRYPT_HASH` with the part after `hurka:`. Tlačič does not start without it.

4. Start the example:

   ```sh
   docker compose up -d
   ```

Ochutnávač is then on `http://localhost:8080` and Špión on `http://localhost:8080/admin`. In the connection settings of either app, choose Basic authentication and enter the user and password.

The example starts with a virtual printer, so no real one is needed.

## Configuration

| File                             | Content                                                                                                   |
| -------------------------------- | --------------------------------------------------------------------------------------------------------- |
| [`compose.yaml`](compose.yaml)   | Services, published port and printer devices                                                              |
| [`nginx.conf`](nginx.conf)       | Paths of the proxy                                                                                        |
| [`printers.yaml`](printers.yaml) | Printers, logins and host names, see the [fields](../hurka-tlacic/README.md#configuration-file) of Tlačič |

The images are the `latest` ones. To use a fixed version, set `HURKA_VERSION`, such as `HURKA_VERSION=1.2.3`, in an `.env` file in this folder.

### Origin

Tlačič accepts requests only for `localhost`, other names without a dot, and IP addresses. The apps may call only their own origin and `http://localhost:8080`. To use another address, such as `https://print.example.com`:

1. Set `HURKA_ORIGIN=https://print.example.com` in `.env`. It is written as `scheme://host[:port]`, without a path or trailing slash.
2. In `printers.yaml`, uncomment `allowed_hosts` and list `print.example.com` there. IP addresses can be left out.
3. Run `docker compose up -d --force-recreate`.

A proxy in front of the example must pass on the original `Host` header, in NGINX with `proxy_set_header Host $host;`.

### Logins

Logins are set in `printers.yaml` and apply to every `/api` request:

- `users` are for people using the apps. To add another one, repeat step 2 of the [quick start](#quick-start) with their name and add the result as a new entry.
- `tokens_sha256` are for scripts and other programs, which send `Authorization: Bearer TOKEN`. See how to [generate a token](../hurka-tlacic/README.md#authentication).

Both can also be generated in the configuration editor of [Špión](../hurka-web/apps/hurka-spion/README.md#configuration). The file contains only hashes, but do not commit or publish it once it has yours.

### USB printer

1. In `printers.yaml`, set `device` to `usblp:/dev/usb/lp0` and the other fields to match your printer.
2. In `compose.yaml`, uncomment `devices` and `group_add` of `hurka-tlacic`.
3. If `stat -c %g /dev/usb/lp0` prints a group other than 7, set it as `PRINTER_GID` in `.env`.
4. Run `docker compose up -d --force-recreate`.

### Network printer

In `printers.yaml`, set `device` to the address of the printer, such as `tcp:192.168.1.50:9100`, and the other fields to match it. No changes to `compose.yaml` are needed. See [network printers](../hurka-tlacic/README.md#network-printers).

After later changes to `printers.yaml`, run `docker compose restart hurka-tlacic`.

### Access from other machines

The port is published only on `127.0.0.1`. Before changing that in `compose.yaml`:

1. Set up TLS, as the password and print jobs are otherwise sent in plain text.
2. Change the [origin](#origin) to the address the apps will be opened on.

## Stopping

```sh
docker compose down
```

The queue is kept in `hurka-tlacic/data`. To delete it too, run `sudo find ../hurka-tlacic/data -mindepth 1 ! -name .gitkeep -delete`.
