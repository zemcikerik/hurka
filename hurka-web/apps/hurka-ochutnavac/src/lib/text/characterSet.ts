import { isPrintableAscii } from './ascii';
import { hasRightToLeft } from './rightToLeft';

const UNDEFINED = '\uFFFD';

export interface CharacterSet {
  has: (ch: string) => boolean;
  encode: (text: string) => Uint8Array;
}

export function createCharacterSet(upper = ''): CharacterSet {
  const bytes = new Map(Array.from(upper, (ch, i) => [ch, 0x80 + i] as const));
  bytes.delete(UNDEFINED);
  const byteOf = (ch: string) => (isPrintableAscii(ch) ? ch.charCodeAt(0) : bytes.get(ch));
  return {
    has: (ch) => byteOf(ch) !== undefined,
    encode: (text) =>
      Uint8Array.from(Array.from(text), (ch) => {
        const byte = byteOf(ch);
        if (byte === undefined) {
          throw new RangeError('Text has characters outside of its code page');
        }
        return byte;
      }),
  };
}

export function unsupportedChars(text: string, { has }: CharacterSet): string[] {
  return [...new Set(text.normalize('NFC'))].filter(
    (ch) => !/[\n\r\t]/.test(ch) && (!has(ch) || hasRightToLeft(ch)),
  );
}
