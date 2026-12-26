export interface RgbaImage {
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
}

export function rgbaToGray(rgba: ArrayLike<number>, width: number, height: number): Float32Array {
  const n = width * height;
  const gray = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    const a = (rgba[o + 3] ?? 255) / 255;
    const lum = 0.299 * (rgba[o] ?? 0) + 0.587 * (rgba[o + 1] ?? 0) + 0.114 * (rgba[o + 2] ?? 0);
    gray[i] = lum * a + 255 * (1 - a);
  }
  return gray;
}
