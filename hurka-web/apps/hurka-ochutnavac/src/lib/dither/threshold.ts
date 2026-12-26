export function threshold(
  gray: ArrayLike<number>,
  width: number,
  height: number,
  level = 128,
): Uint8Array {
  const n = width * height;
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = (gray[i] ?? 255) < level ? 1 : 0;
  }
  return out;
}
