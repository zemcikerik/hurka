import type { CodePage } from 'hurka-uniforma/lib/spooler/codePages';
import type { MonoBitmap } from '../raster/bitmap';
import { createCharacterSet } from '../text/characterSet';

export const DEFAULT_BAND_HEIGHT = 128;

const NO_BYTES = new Uint8Array(0);
const LINE_FEED = Uint8Array.of(0x0a);
const ESC_INIT = Uint8Array.of(0x1b, 0x40);
const CANCEL_KANJI = Uint8Array.of(0x1c, 0x2e);
export const CUT_PARTIAL = Uint8Array.of(0x1d, 0x56, 0x42, 0x00);

export function feedLines(lines: number): Uint8Array {
  const n = Math.max(0, Math.floor(lines));
  const out: number[] = [];
  for (let left = n; left > 0; left -= 255) {
    out.push(0x1b, 0x64, Math.min(255, left));
  }
  return Uint8Array.from(out);
}

export function rasterHeader(bytesPerRow: number, rows: number): Uint8Array {
  const valid = (size: number) => Number.isInteger(size) && size >= 1 && size <= 0xffff;
  if (!valid(bytesPerRow) || !valid(rows)) {
    throw new RangeError('Raster band size out of range');
  }
  return Uint8Array.of(
    0x1d,
    0x76,
    0x30,
    0x00,
    bytesPerRow & 0xff,
    bytesPerRow >> 8,
    rows & 0xff,
    rows >> 8,
  );
}

function rasterBands(bitmap: MonoBitmap, bandHeight = DEFAULT_BAND_HEIGHT): Uint8Array[] {
  const { bytesPerRow, height, data } = bitmap;
  const band = Math.max(1, Math.floor(bandHeight));
  const parts: Uint8Array[] = [];
  for (let y = 0; y < height; y += band) {
    const end = Math.min(height, y + band);
    parts.push(
      rasterHeader(bytesPerRow, end - y),
      data.subarray(y * bytesPerRow, end * bytesPerRow),
    );
  }
  return parts;
}

function concatBytes(parts: readonly Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

interface FinishOptions {
  initialize: boolean;
  feed: number;
  cut: boolean;
}

export interface RasterOptions extends FinishOptions {
  bandHeight?: number;
}

interface TextOptions extends FinishOptions {
  cancelKanji: boolean;
}

function finishJob(chunks: readonly Uint8Array[], options: FinishOptions): Uint8Array<ArrayBuffer> {
  return concatBytes([
    options.initialize ? ESC_INIT : NO_BYTES,
    ...chunks,
    feedLines(options.feed),
    options.cut ? CUT_PARTIAL : NO_BYTES,
  ]);
}

export function encodeRaster(bitmap: MonoBitmap, options: RasterOptions): Uint8Array<ArrayBuffer> {
  if (bitmap.height === 0 || bitmap.width === 0) {
    throw new RangeError('Nothing to print');
  }
  return finishJob(rasterBands(bitmap, options.bandHeight), options);
}

export function encodeTextRaw(
  lines: readonly string[],
  codePage: CodePage | null,
  options: TextOptions,
): Uint8Array<ArrayBuffer> {
  const { encode } = createCharacterSet(codePage?.characters);
  const select = codePage
    ? [options.cancelKanji ? CANCEL_KANJI : NO_BYTES, Uint8Array.of(0x1b, 0x74, codePage.number)]
    : [];
  const chunks = lines.flatMap((line) => [encode(line), LINE_FEED]);
  return finishJob([...select, ...chunks], options);
}
