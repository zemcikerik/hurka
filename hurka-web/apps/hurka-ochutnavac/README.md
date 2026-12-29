# Húrka Ochutnávač

<img src="icon.png" alt="Húrka Ochutnávač icon" width="160">

Húrka Ochutnávač is a web app for printing text, images, Markdown, barcodes and QR codes on receipt printers through [Húrka Tlačič](../../../hurka-tlacic/README.md). It shows a preview of the receipt and follows the job until it is printed.

## Quick start

### Development

Run in the root folder of the [monorepo](../../README.md), with Tlačič running:

```sh
npm ci
HURKA_API_TARGET=http://127.0.0.1:8080 npm run dev -w hurka-ochutnavac
```

The app is then on `http://localhost:5173`.

### Docker

Run the published image:

```sh
docker run -d -p 127.0.0.1:8081:8080 ghcr.io/zemcikerik/hurka-ochutnavac
```

Or build it in the root folder of the monorepo:

```sh
docker build --build-arg APP=hurka-ochutnavac -t hurka-ochutnavac .
docker run -d -p 127.0.0.1:8081:8080 hurka-ochutnavac
```

By default, the image only serves the page. See the monorepo README for [connecting it to Tlačič](../../README.md#connection).

## Printing

Choose a printer, prepare the content in one of the tabs and print it. The line width comes from the `characters_per_line` and `dots_per_line` of the printer.

### Text

Text is wrapped to the line width and can be aligned left, center or right.

| Print as     | Description                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Automatic    | Printer font if the code page has all characters, image otherwise. Always an image for right-to-left text, such as Hebrew or Arabic.  |
| Printer font | Fast, but only with the characters of the code page. Others are replaced, such as `č` with `c` and `€` with `EUR`, or `?` if unknown. |
| Image        | Keeps diacritics and symbols.                                                                                                         |

Only ASCII is available until the printer has others configured, see [code pages](../../../hurka-tlacic/README.md#code-pages).

### Images

Choose a file, drop it on the page or paste it. Any image format the browser can decode works.

| Setting      | Value                                                                               | Default         |
| ------------ | ----------------------------------------------------------------------------------- | --------------- |
| Width        | Full line, or custom from 8 dots                                                    | Full            |
| Position     | Left, center or right, for custom width                                             | Center          |
| Rotation     | 0°, 90°, 180° or 270°                                                               | 0°              |
| Limit height | Maximum height in dots, from 8                                                      | Off             |
| Brightness   | -100 to 100                                                                         | 0               |
| Contrast     | -100 to 100                                                                         | 0               |
| Gamma        | 0.2 to 3                                                                            | 1               |
| Invert       | On or off                                                                           | Off             |
| Dithering    | Floyd-Steinberg, Atkinson, Bayer 4×4, Bayer 8×8, or threshold with a level of 1-254 | Floyd-Steinberg |

### Markdown

Supports headings, bold, italic, lists, quotes, code, rules and tables, and is always printed as an image.

- Images can be inserted, pasted or dropped into the editor. Images linked from the web are not loaded, only their description is printed.
- HTML is printed as text.
- Links are printed without their address.

### Barcodes

| Type     | Content                                                                  |
| -------- | ------------------------------------------------------------------------ |
| Code 128 | ASCII letters, digits and symbols                                        |
| Code 39  | Letters, printed as capitals, digits, spaces and `-` `.` `$` `/` `+` `%` |
| EAN-13   | 12 digits, or 13 with the check digit                                    |
| EAN-8    | 7 digits, or 8 with the check digit                                      |
| UPC-A    | 11 digits, or 12 with the check digit                                    |
| ITF      | Even number of digits                                                    |

A missing check digit is added. The bars can be 24-240 dots high.

### QR codes

Any text or link, encoded as UTF-8. The error correction is low, medium (default), quartile or high.

### Paper and finishing

| Option              | Value                        | Default     | Description                                                     |
| ------------------- | ---------------------------- | ----------- | --------------------------------------------------------------- |
| Extra feed          | 0-10 lines                   | 0           | Added to the `feed_lines` of the printer.                       |
| Reset printer first | Like Tlačič, always or never | Like Tlačič | Send `ESC @` before printing. Like Tlačič follows `initialize`. |
| Raster band height  | 24, 64, 128, 255 or 512 rows | 128         | Lower it if a printer with a small buffer garbles images.       |
| Cut after printing  | On or off                    | Off         | Only for printers with a cutter.                                |

## Jobs

| Content                                      | Sent as                                           |
| -------------------------------------------- | ------------------------------------------------- |
| Text in the printer font                     | `text` job                                        |
| Same, with a cut or reset override           | `raw` job with encoded text and ESC/POS commands  |
| Images, Markdown, codes and text as an image | `raw` job with ESC/POS raster graphics (`GS v 0`) |

Every print has an `Idempotency-Key`. If the response is lost, printing the same content again reuses the key, so it is not printed twice. This lasts until the page is reloaded.

Recent jobs are listed below the editor, where unfinished ones can be cancelled.

## Browser storage

The text, Markdown, barcode and QR code drafts, selected printer and tab, and theme are kept in the browser's local storage. Images are not kept.

## Development

Scripts are run with `-w hurka-ochutnavac` in the root folder:

| Command           | Description                       |
| ----------------- | --------------------------------- |
| `npm run dev`     | Start the development server      |
| `npm run build`   | Check types and build into `dist` |
| `npm run preview` | Serve the build                   |
