export interface Adjustments {
  brightness: number;
  contrast: number;
  gamma: number;
  invert: boolean;
}

export const NEUTRAL_ADJUSTMENTS: Adjustments = {
  brightness: 0,
  contrast: 0,
  gamma: 1,
  invert: false,
};

function clamp255(v: number): number {
  return Math.max(0, Math.min(255, v));
}

export function applyAdjustments(gray: Float32Array, adj: Adjustments): Float32Array {
  const identity = adj.brightness === 0 && adj.contrast === 0 && adj.gamma === 1 && !adj.invert;
  if (identity) {
    return gray;
  }
  const offset = adj.brightness * 2.55;
  const contrast = Math.max(-254, Math.min(254, adj.contrast * 2.55));
  const contrastFactor = (259 * (contrast + 255)) / (255 * (259 - contrast));
  const invGamma = 1 / Math.max(0.01, adj.gamma);
  for (let i = 0; i < gray.length; i++) {
    let v = gray[i] ?? 255;
    v = clamp255(v + offset);
    v = clamp255(contrastFactor * (v - 128) + 128);
    if (adj.gamma !== 1) {
      v = 255 * Math.pow(v / 255, invGamma);
    }
    if (adj.invert) {
      v = 255 - v;
    }
    gray[i] = v;
  }
  return gray;
}
