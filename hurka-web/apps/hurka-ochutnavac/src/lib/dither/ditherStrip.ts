import type { DitherAlgorithm } from './algorithms';
import { dither } from './dither';
import { ATKINSON, diffuseRows, DIFFUSION_ROWS, FLOYD_STEINBERG } from './errorDiffusion';

interface DitheredStrip {
  bits: Uint8Array;
  carry: Float32Array;
}

export function ditherStrip(
  gray: Float32Array,
  width: number,
  algorithm: DitherAlgorithm,
  level: number,
  last: boolean,
): DitheredStrip {
  const height = gray.length / width;
  if (algorithm !== 'floyd-steinberg' && algorithm !== 'atkinson') {
    return { bits: dither(gray, width, height, algorithm, level), carry: new Float32Array(0) };
  }
  const rows = last ? height : Math.max(0, height - DIFFUSION_ROWS);
  const kernel = algorithm === 'atkinson' ? ATKINSON : FLOYD_STEINBERG;
  const bits = diffuseRows(gray, width, height, kernel, rows);
  return { bits, carry: gray.slice(rows * width) };
}
