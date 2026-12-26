import * as v from 'valibot';
import { base64Utf8 } from '../util/base64';

export const AuthSchema = v.variant('type', [
  v.object({ type: v.literal('none') }),
  v.object({ type: v.literal('basic'), username: v.string(), password: v.string() }),
  v.object({ type: v.literal('bearer'), token: v.string() }),
]);

export type AuthConfig = v.InferOutput<typeof AuthSchema>;

export function basicAuthHeader(username: string, password: string): string {
  return `Basic ${base64Utf8(`${username}:${password}`)}`;
}

function hasControlChars(text: string): boolean {
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code < 0x20 || code === 0x7f) {
      return true;
    }
  }
  return false;
}

export function validateAuth(auth: AuthConfig): string | null {
  switch (auth.type) {
    case 'none':
      return null;
    case 'basic':
      if (auth.username === '') {
        return 'Enter a username.';
      }
      if (auth.username.includes(':')) {
        return 'The username cannot contain a colon (:).';
      }
      if (hasControlChars(auth.username + auth.password)) {
        return 'Username and password cannot contain control characters.';
      }
      return null;
    case 'bearer':
      if (auth.token === '') {
        return 'Enter a token.';
      }
      if (!/^[\x21-\x7E]+$/.test(auth.token)) {
        return 'The token can only contain visible ASCII characters, without spaces.';
      }
      return null;
  }
}

export function authorizationHeader(auth: AuthConfig): string | undefined {
  switch (auth.type) {
    case 'none':
      return undefined;
    case 'basic':
      return basicAuthHeader(auth.username, auth.password);
    case 'bearer':
      return `Bearer ${auth.token}`;
  }
}
