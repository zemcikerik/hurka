import type { PreparedPrint } from './preparedPrint';

function hash(bytes: Uint8Array): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < bytes.length; i++) {
    const byte = bytes[i] ?? 0;
    a = Math.imul(a ^ byte, 0x9e3779b1);
    b = Math.imul(b ^ byte, 0x5f356495);
  }
  return `${(a >>> 0).toString(16)}-${(b >>> 0).toString(16)}`;
}

export function fingerprint(print: PreparedPrint): string {
  const bytes =
    print.kind === 'text' ? new TextEncoder().encode(JSON.stringify(print.content)) : print.data;
  return [print.printerId, print.kind, bytes.length, hash(bytes)].join(' ');
}
