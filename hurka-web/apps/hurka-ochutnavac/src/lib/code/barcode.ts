import JsBarcode from 'jsbarcode';
import { isPrintableAscii } from '../text/ascii';

export const BARCODE_FORMATS = {
  CODE128: { label: 'Code 128', rule: 'Letters, digits and symbols, without diacritics.' },
  CODE39: { label: 'Code 39', rule: 'Letters, printed as capitals, digits, spaces and -.$/+%' },
  EAN13: { label: 'EAN-13', rule: '12 digits, or 13 with a correct check digit.' },
  EAN8: { label: 'EAN-8', rule: '7 digits, or 8 with a correct check digit.' },
  UPC: { label: 'UPC-A', rule: '11 digits, or 12 with a correct check digit.' },
  ITF: { label: 'ITF', rule: 'Even number of digits.' },
} as const;

export type BarcodeFormat = keyof typeof BARCODE_FORMATS;

const QUIET_ZONE = Array<boolean>(11).fill(false);

export function encodeBarcode(
  content: string,
  format: BarcodeFormat,
): { modules: boolean[]; text: string } {
  const { rule } = BARCODE_FORMATS[format];

  if (!isPrintableAscii(content)) {
    throw new Error(rule);
  }

  const target: { encodings: { data: string; text: string }[] } = { encodings: [] };

  try {
    JsBarcode(target, content, { format, flat: true });
  } catch (cause) {
    throw new Error(rule, { cause });
  }

  const bars = target.encodings.flatMap(({ data }) => Array.from(data, (bit) => bit === '1'));
  return {
    modules: [...QUIET_ZONE, ...bars, ...QUIET_ZONE],
    text: target.encodings.map(({ text }) => text).join(''),
  };
}
