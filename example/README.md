# Example deployment

This runs all of [Húrka](../README.md) with Docker Compose, using the published images, with NGINX proxy.

| Path     | Service                                                          |
| -------- | ---------------------------------------------------------------- |
| `/`      | [Húrka Ochutnávač](../hurka-web/apps/hurka-ochutnavac/README.md) |
| `/admin` | [Húrka Špión](../hurka-web/apps/hurka-spion/README.md)           |
| `/api`   | [Húrka Tlačič](../hurka-tlacic/README.md)                        |

The apps find Tlačič on their own, as `/api` is on the same origin, so no backend URL or CORS is needed. `/api` is protected by Basic authentication. The apps themselves are only static pages and open without a password.

## Quick start

Run in this folder. The first command makes the user 10001, which the container of Tlačič runs as, the owner of its data folder. The second one asks for a password and saves its hash for the user `hurka`:

```sh
sudo chown 10001:10001 ../hurka-tlacic/data
docker run --rm -it -u "$(id -u):$(id -g)" -v "$PWD:/work" -w /work httpd:alpine \
  htpasswd -cB hurka.htpasswd hurka
docker compose up -d
```

Ochutnávač is then on `http://localhost:8080` and Špión on `http://localhost:8080/admin`. In the connection settings of either app, choose Basic authentication and enter the user and password.

The example starts with a virtual printer, so no real one is needed.

## Configuration

| File                             | Content                                                                            |
| -------------------------------- | ---------------------------------------------------------------------------------- |
| [`compose.yaml`](compose.yaml)   | Services, published port and printer devices                                       |
| [`nginx.conf`](nginx.conf)       | Paths, host name and authentication of the proxy                                   |
| `hurka.htpasswd`                 | Users of `/api`                                                                    |
| [`printers.yaml`](printers.yaml) | Printers, see the [fields](../hurka-tlacic/README.md#configuration-file) of Tlačič |

The images are the `latest` ones. To use a fixed version, set `HURKA_VERSION`, such as `HURKA_VERSION=1.2.3`, in an `.env` file in this folder.

### Origin

The example accepts requests only for `localhost`, and the apps may call only `http://localhost:8080`. To use another address, such as `https://print.example.com`:

1. Set `HURKA_ORIGIN=https://print.example.com` in `.env`. It is written as `scheme://host[:port]`, without a path or trailing slash.
2. In `nginx.conf`, replace `localhost` in the `$host` check with `print.example.com`.
3. Run `docker compose up -d --force-recreate`.

A proxy in front of the example must pass on the original `Host` header, in NGINX with `proxy_set_header Host $host;`.

### Users

Each line of `hurka.htpasswd` is one user. To add another one, or change a password:

```sh
docker run --rm -it -u "$(id -u):$(id -g)" -v "$PWD:/work" -w /work httpd:alpine \
  htpasswd -B hurka.htpasswd USER
```

The file must be readable by the user 101, which NGINX runs as.

### USB printer

1. In `printers.yaml`, set `device` to `usblp:/dev/usb/lp0` and the other fields to match your printer.
2. In `compose.yaml`, uncomment `devices` and `group_add` of `hurka-tlacic`.
3. If `stat -c %g /dev/usb/lp0` prints a group other than 7, set it as `PRINTER_GID` in `.env`.
4. Run `docker compose up -d --force-recreate`.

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
