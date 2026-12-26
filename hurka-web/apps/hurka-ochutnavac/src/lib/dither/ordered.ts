const BAYER2 = [
  [0, 2],
  [3, 1],
];

export function bayerMatrix(n: number): number[][] {
  let m = BAYER2;
  while (m.length < n) {
    const size = m.length;
    const next: number[][] = [];
    for (let y = 0; y < size * 2; y++) {
      const row: number[] = [];
      for (let x = 0; x < size * 2; x++) {
        const base = 4 * (m[y % size]?.[x % size] ?? 0);
        const quadrant = BAYER2[Math.floor(y / size)]?.[Math.floor(x / size)] ?? 0;
        row.push(base + quadrant);
      }
      next.push(row);
    }
    m = next;
  }
  return m;
}

const BAYER4 = bayerMatrix(4);
const BAYER8 = bayerMatrix(8);

export function ordered(
  gray: ArrayLike<number>,
  width: number,
  height: number,
  size: 4 | 8,
): Uint8Array {
  const matrix = size === 4 ? BAYER4 : BAYER8;
  const cells = size * size;
  const out = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const row = matrix[y % size] ?? [];
    for (let x = 0; x < width; x++) {
      const t = (((row[x % size] ?? 0) + 0.5) / cells) * 255;
      out[y * width + x] = (gray[y * width + x] ?? 255) < t ? 1 : 0;
    }
  }
  return out;
}
