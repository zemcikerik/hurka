import { isScalar, type Scalar } from 'yaml';

const MAX_INT = 2 ** 31 - 1;

export function scalarText(node: Scalar): string {
  return node.source ?? String(node.value);
}

export function isNull(node: Scalar): boolean {
  return node.type === 'PLAIN' && ['', '~', 'null', 'Null', 'NULL'].includes(scalarText(node));
}

export function isUnset(node: unknown): boolean {
  return (
    node === undefined ||
    node === null ||
    (isScalar(node) && isNull(node) && node.tag === undefined && node.anchor === undefined)
  );
}

function radixOf(digits: string): number {
  if (/^0x/i.test(digits)) {
    return 16;
  }
  return digits.startsWith('0') ? 8 : 10;
}

export function parseInteger(text: string): number | null {
  const match = /^([+-]?)(0[xX][0-9a-fA-F]+|0[0-7]*|[1-9][0-9]*)\s*$/.exec(text);
  if (!match) {
    return null;
  }
  const [, sign, digits = ''] = match;
  const size = Number.parseInt(digits, radixOf(digits));
  if (size > MAX_INT) {
    return null;
  }
  return sign === '-' && size !== 0 ? -size : size;
}

export function parseBoolean(text: string): boolean | null {
  if (!/^([a-z]+|[A-Z][a-z]*|[A-Z]+)$/.test(text)) {
    return null;
  }
  const word = text.toLowerCase();
  if (['y', 'yes', 'true', 'on'].includes(word)) {
    return true;
  }
  if (['n', 'no', 'false', 'off'].includes(word)) {
    return false;
  }
  return null;
}
