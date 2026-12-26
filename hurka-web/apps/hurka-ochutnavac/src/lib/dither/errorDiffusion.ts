type Kernel = readonly (readonly [dx: number, dy: number, weight: number])[];

export const FLOYD_STEINBERG: Kernel = [
  [1, 0, 7 / 16],
  [-1, 1, 3 / 16],
  [0, 1, 5 / 16],
  [1, 1, 1 / 16],
];

export const ATKINSON: Kernel = [
  [1, 0, 1 / 8],
  [2, 0, 1 / 8],
  [-1, 1, 1 / 8],
  [0, 1, 1 / 8],
  [1, 1, 1 / 8],
  [0, 2, 1 / 8],
];

export const DIFFUSION_ROWS = 2;

export function diffuseRows(
  buf: Float32Array,
  width: number,
  height: number,
  kernel: Kernel,
  rows: number,
): Uint8Array {
  const out = new Uint8Array(width * rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const old = buf[i] ?? 255;
      const black = old < 128;
      out[i] = black ? 1 : 0;
      const err = old - (black ? 0 : 255);
      for (const [dx, dy, w] of kernel) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= width || ny >= height) {
          continue;
        }
        const j = ny * width + nx;
        buf[j] = (buf[j] ?? 0) + err * w;
      }
    }
  }
  return out;
}

export function floydSteinberg(gray: ArrayLike<number>, width: number, height: number) {
  return diffuseRows(Float32Array.from(gray), width, height, FLOYD_STEINBERG, height);
}

export function atkinson(gray: ArrayLike<number>, width: number, height: number) {
  return diffuseRows(Float32Array.from(gray), width, height, ATKINSON, height);
}
