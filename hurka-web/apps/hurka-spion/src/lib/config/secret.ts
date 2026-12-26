import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';

export type SecretKind = 'password' | 'token';

const SECRET_BYTES = 32;
const BCRYPT_COST = 10;
const MAX_PASSWORD_BYTES = 72;

export function randomSecret(): string {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(SECRET_BYTES)));
}

export function passwordProblem(password: string): string | undefined {
  if (password === '') {
    return 'Enter a password.';
  }
  if (utf8ToBytes(password).length > MAX_PASSWORD_BYTES) {
    return `A password can have up to ${MAX_PASSWORD_BYTES} bytes.`;
  }
  return undefined;
}

export async function hashSecret(kind: SecretKind, secret: string): Promise<string> {
  if (kind === 'token') {
    return bytesToHex(sha256(utf8ToBytes(secret)));
  }
  const { hash } = await import('bcryptjs');
  return hash(secret, BCRYPT_COST);
}
