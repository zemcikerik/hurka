import type { DitherAlgorithm } from '../dither/algorithms';
import { ditherStrip } from '../dither/ditherStrip';
import { applyAdjustments, type Adjustments } from './adjustments';
import { packBits, type MonoBitmap } from './bitmap';
import { rgbaToGray, type RgbaImage } from './grayscale';

export interface RasterSettings {
  adjustments: Adjustments;
  algorithm: DitherAlgorithm;
  level: number;
}

export interface StripRequest extends RgbaImage, RasterSettings {
  carry: Float32Array;
  last: boolean;
}

interface StripResult {
  bitmap: MonoBitmap;
  carry: Float32Array;
}

export function rasterizeStrip(req: StripRequest): StripResult {
  const { width, carry } = req;
  const strip = applyAdjustments(rgbaToGray(req.rgba, width, req.height), req.adjustments);
  const gray = new Float32Array(carry.length + strip.length);
  gray.set(carry);
  gray.set(strip, carry.length);
  const dithered = ditherStrip(gray, width, req.algorithm, req.level, req.last);
  return {
    bitmap: packBits(dithered.bits, width, dithered.bits.length / width),
    carry: dithered.carry,
  };
}
