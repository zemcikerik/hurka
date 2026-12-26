import type { AuthConfig } from './auth';

export type StorageMode = 'session' | 'local';

export interface ConnectionSettings {
  baseUrl: string;
  auth: AuthConfig;
  storage: StorageMode;
}

export const DEFAULT_SETTINGS: ConnectionSettings = {
  baseUrl: '',
  auth: { type: 'none' },
  storage: 'session',
};
