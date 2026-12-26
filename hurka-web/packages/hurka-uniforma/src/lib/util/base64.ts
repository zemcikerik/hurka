const CHUNK_BYTES = 0x8000;

export function base64Bytes(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK_BYTES) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK_BYTES));
  }
  return btoa(binary);
}

export function base64Utf8(text: string): string {
  return base64Bytes(new TextEncoder().encode(text));
}
