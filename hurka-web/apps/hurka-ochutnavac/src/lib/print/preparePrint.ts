import type { TextContent } from 'hurka-uniforma/lib/api/api';
import { ASCII_CODE_PAGE, type CodePage } from 'hurka-uniforma/lib/spooler/codePages';
import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
import type { MonoBitmap } from '../raster/bitmap';
import { encodeRaster, encodeTextRaw } from './escpos';
import { rasterLengthMm, textLengthMm } from './paperLength';
import { sizeWarnings, type PreparedPrint } from './preparedPrint';
import { encodingOptions, type PrintOptions } from './printOptions';

function jsonJobText(lines: readonly string[], extraFeed: number): string {
  return lines.join('\n') + '\n' + '\n'.repeat(extraFeed);
}

function rawPrint(
  label: string,
  printer: Printer,
  data: Uint8Array<ArrayBuffer>,
  lengthMm: number,
): PreparedPrint {
  return {
    kind: 'raw',
    label,
    printerId: printer.id,
    data,
    bytes: data.length,
    lengthMm,
    warnings: sizeWarnings(lengthMm, data.length),
  };
}

export function prepareText(
  lines: readonly string[],
  printer: Printer,
  options: PrintOptions,
  codePage: CodePage | null,
): PreparedPrint {
  const label = 'Text receipt';
  const encoding = encodingOptions(options, printer);
  const lengthMm = textLengthMm(lines.length + encoding.feed);

  if (options.cut || encoding.initialize !== printer.initialize) {
    const data = encodeTextRaw(lines, codePage, {
      ...encoding,
      cancelKanji: printer.cancel_kanji,
    });
    return rawPrint(label, printer, data, lengthMm);
  }

  const name = codePage?.name ?? ASCII_CODE_PAGE;
  const content: TextContent = {
    text: jsonJobText(lines, options.extraFeed),
    ...(name !== printer.code_page && { code_page: name }),
  };
  const { length: bytes } = new TextEncoder().encode(JSON.stringify(content));
  return {
    kind: 'text',
    label,
    printerId: printer.id,
    content,
    bytes,
    lengthMm,
    warnings: sizeWarnings(lengthMm, bytes),
  };
}

export function prepareRaster(
  label: string,
  bitmap: MonoBitmap | null,
  printer: Printer | null,
  options: PrintOptions,
): PreparedPrint | null {
  if (!printer || !bitmap || bitmap.width !== printer.dots_per_line) {
    return null;
  }
  const encoding = encodingOptions(options, printer);
  const lengthMm = rasterLengthMm(bitmap.height) + textLengthMm(encoding.feed);
  return rawPrint(label, printer, encodeRaster(bitmap, encoding), lengthMm);
}
