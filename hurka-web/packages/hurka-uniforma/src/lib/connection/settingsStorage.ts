import * as v from 'valibot';
import { AuthSchema, validateAuth } from './auth';
import { validateBaseUrl } from './baseUrl';
import { DEFAULT_SETTINGS, type ConnectionSettings, type StorageMode } from './settings';

// Without the app's prefix, so that apps on the same origin share one connection.
const SETTINGS_KEY = 'hurka.connection';

const SavedSettings = v.pipe(
  v.string(),
  v.parseJson(),
  v.object({ baseUrl: v.string(), auth: AuthSchema }),
);

function parseSettings(json: string | null, storage: StorageMode): ConnectionSettings | null {
  const saved = v.safeParse(SavedSettings, json);
  if (!saved.success) {
    return null;
  }
  const { baseUrl, auth } = saved.output;
  const url = validateBaseUrl(baseUrl);
  if (!url.ok || validateAuth(auth) !== null) {
    return null;
  }
  return { baseUrl: url.value, auth, storage };
}

type SettingsStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface StoragePair {
  session: SettingsStore | null;
  local: SettingsStore | null;
}

function safeGet(store: SettingsStore | null, key: string): string | null {
  try {
    return store?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function loadSettings(stores: StoragePair): ConnectionSettings {
  return (
    parseSettings(safeGet(stores.session, SETTINGS_KEY), 'session') ??
    parseSettings(safeGet(stores.local, SETTINGS_KEY), 'local') ??
    DEFAULT_SETTINGS
  );
}

export function saveSettings(stores: StoragePair, settings: ConnectionSettings): void {
  const [target, other] =
    settings.storage === 'local' ? [stores.local, stores.session] : [stores.session, stores.local];
  const json = JSON.stringify({ baseUrl: settings.baseUrl, auth: settings.auth });
  try {
    other?.removeItem(SETTINGS_KEY);
    target?.setItem(SETTINGS_KEY, json);
  } catch {
    // Storage can be disabled or full; settings then last for this page only.
  }
}

export function clearSettings(stores: StoragePair): void {
  for (const store of [stores.session, stores.local]) {
    try {
      store?.removeItem(SETTINGS_KEY);
    } catch {
      // Storage disabled: nothing was saved in it either.
    }
  }
}

export function browserStores(): StoragePair {
  const get = (name: 'sessionStorage' | 'localStorage') => {
    try {
      return window[name];
    } catch {
      return null;
    }
  };
  return { session: get('sessionStorage'), local: get('localStorage') };
}
