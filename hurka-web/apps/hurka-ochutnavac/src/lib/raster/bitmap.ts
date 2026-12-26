export interface MonoBitmap {
  width: number;
  height: number;
  bytesPerRow: number;
  data: Uint8Array;
}

export function packBits(bits: ArrayLike<number>, width: number, height: number): MonoBitmap {
  if (bits.length < width * height) {
    throw new RangeError('Not enough pixels for the size');
  }
  const bytesPerRow = Math.ceil(width / 8);
  const data = new Uint8Array(bytesPerRow * height);
  for (let y = 0; y < height; y++) {
    const rowIn = y * width;
    const rowOut = y * bytesPerRow;
    for (let x = 0; x < width; x++) {
      if (bits[rowIn + x]) {
        const index = rowOut + (x >> 3);
        data[index] = (data[index] ?? 0) | (0x80 >> (x & 7));
      }
    }
  }
  return { width, height, bytesPerRow, data };
}

export function bitmapRows(bitmap: MonoBitmap, top: number, rows: number): MonoBitmap {
  const { width, bytesPerRow } = bitmap;
  const height = Math.min(rows, bitmap.height - top);
  const data = bitmap.data.subarray(top * bytesPerRow, (top + height) * bytesPerRow);
  return { width, height, bytesPerRow, data };
}

export function getDot(bitmap: MonoBitmap, x: number, y: number): 0 | 1 {
  const byte = bitmap.data[y * bitmap.bytesPerRow + (x >> 3)] ?? 0;
  return byte & (0x80 >> (x & 7)) ? 1 : 0;
}

type Rgba = readonly [red: number, green: number, blue: number, alpha: number];

const BLACK: Rgba = [0, 0, 0, 255];
const WHITE: Rgba = [255, 255, 255, 255];

export function bitmapToRgba(
  bitmap: MonoBitmap,
  ink: Rgba = BLACK,
  paper: Rgba = WHITE,
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(bitmap.width * bitmap.height * 4);
  for (let y = 0; y < bitmap.height; y++) {
    for (let x = 0; x < bitmap.width; x++) {
      const color = getDot(bitmap, x, y) ? ink : paper;
      const o = (y * bitmap.width + x) * 4;
      out[o] = color[0];
      out[o + 1] = color[1];
      out[o + 2] = color[2];
      out[o + 3] = color[3];
    }
  }
  return out;
}
