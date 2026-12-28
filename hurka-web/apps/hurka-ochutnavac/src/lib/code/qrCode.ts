import { encode } from 'uqr';

export const ERROR_CORRECTIONS = [
  { value: 'L', label: 'Low (7%)' },
  { value: 'M', label: 'Medium (15%)' },
  { value: 'Q', label: 'Quartile (25%)' },
  { value: 'H', label: 'High (30%)' },
] as const;

export type ErrorCorrection = (typeof ERROR_CORRECTIONS)[number]['value'];

const QUIET_ZONE = 4;

export function encodeQrCode(content: string, ecc: ErrorCorrection): boolean[][] {
  try {
    return encode(content, { ecc, border: QUIET_ZONE }).data;
  } catch (cause) {
    throw new Error('This is too long for a QR code. Shorten it or lower the error correction.', {
      cause,
    });
  }
}
