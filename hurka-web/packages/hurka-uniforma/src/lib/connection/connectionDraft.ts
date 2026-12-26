import type { AuthConfig } from './auth';
import type { ConnectionSettings, StorageMode } from './settings';

export type AuthType = AuthConfig['type'];

export interface ConnectionDraft {
  baseUrl: string;
  authType: AuthType;
  username: string;
  password: string;
  token: string;
  storage: StorageMode;
}

export function toDraft({ baseUrl, auth, storage }: ConnectionSettings): ConnectionDraft {
  return {
    baseUrl,
    authType: auth.type,
    username: auth.type === 'basic' ? auth.username : '',
    password: auth.type === 'basic' ? auth.password : '',
    token: auth.type === 'bearer' ? auth.token : '',
    storage,
  };
}

export function draftAuth(draft: ConnectionDraft): AuthConfig {
  switch (draft.authType) {
    case 'none':
      return { type: 'none' };
    case 'basic':
      return { type: 'basic', username: draft.username, password: draft.password };
    case 'bearer':
      return { type: 'bearer', token: draft.token.trim() };
  }
}
