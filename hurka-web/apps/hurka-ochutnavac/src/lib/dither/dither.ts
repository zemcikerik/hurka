// dithering: grayscale (0 = black .. 255 = white) to one byte per pixel, 1 = black dot

import type { DitherAlgorithm } from './algorithms';
import { atkinson, floydSteinberg } from './errorDiffusion';
import { ordered } from './ordered';
import { threshold } from './threshold';

export function dither(
  gray: ArrayLike<number>,
  width: number,
  height: number,
  algorithm: DitherAlgorithm,
  level = 128,
): Uint8Array {
  switch (algorithm) {
    case 'floyd-steinberg':
      return floydSteinberg(gray, width, height);
    case 'atkinson':
      return atkinson(gray, width, height);
    case 'bayer4':
      return ordered(gray, width, height, 4);
    case 'bayer8':
      return ordered(gray, width, height, 8);
    case 'threshold':
      return threshold(gray, width, height, level);
  }
}
