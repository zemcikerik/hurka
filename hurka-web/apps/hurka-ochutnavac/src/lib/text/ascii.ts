const PRINTABLE_ASCII = /^[\x20-\x7E]*$/;
const NEEDS_TRANSLITERATION = /[^\x20-\x7E\n\r\t]/u;

export function isPrintableAscii(text: string): boolean {
  return PRINTABLE_ASCII.test(text);
}

export function isAsciiSafe(text: string): boolean {
  return !NEEDS_TRANSLITERATION.test(text);
}

export function unsupportedChars(text: string): string[] {
  return [...new Set(text)].filter((ch) => NEEDS_TRANSLITERATION.test(ch));
}
