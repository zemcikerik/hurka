export type DitherAlgorithm = 'floyd-steinberg' | 'atkinson' | 'bayer4' | 'bayer8' | 'threshold';

export const DITHER_LABELS: Record<DitherAlgorithm, string> = {
  'floyd-steinberg': 'Floyd-Steinberg',
  atkinson: 'Atkinson',
  bayer4: 'Ordered (Bayer 4×4)',
  bayer8: 'Ordered (Bayer 8×8)',
  threshold: 'Threshold',
};
