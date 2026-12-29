const PRINTABLE_ASCII = /^[\x20-\x7E]*$/;

export function isPrintableAscii(text: string): boolean {
  return PRINTABLE_ASCII.test(text);
}
