import { createContext } from 'svelte';
import { createApiClient, type ApiClient } from '../../lib/api/api';
import { describeError, type ErrorDescription } from '../../lib/api/describeError';
import { isCrossOrigin } from '../../lib/connection/baseUrl';
import { readConnectionPreset } from '../../lib/connection/connectionMode';
import { DEFAULT_SETTINGS, type ConnectionSettings } from '../../lib/connection/settings';
import {
  browserStores,
  clearSettings,
  loadSettings,
  saveSettings,
  settingsKey,
} from '../../lib/connection/settingsStorage';

type Target = Pick<ConnectionSettings, 'baseUrl' | 'auth'>;

export class Connection {
  readonly pageOrigin = window.location.origin;
  readonly #preset = readConnectionPreset(document);
  readonly #settingsKey = settingsKey(this.#preset.target);
  readonly mode = this.#preset.mode;
  readonly configurable = this.mode !== 'fixed';
  settings = $state.raw(
    this.configurable ? loadSettings(browserStores(), this.#settingsKey) : DEFAULT_SETTINGS,
  );
  readonly api = $derived(this.createApi(this.settings));

  createApi({ baseUrl, auth }: Target): ApiClient {
    return this.mode === 'custom'
      ? createApiClient({ baseUrl, auth })
      : createApiClient({
          baseUrl: new URL('.', document.baseURI).href,
          auth,
          credentials: 'same-origin',
        });
  }

  explainError(
    error: unknown,
    { baseUrl = this.settings.baseUrl, printing = false } = {},
  ): ErrorDescription {
    const { pageOrigin, mode } = this;
    const crossOrigin = isCrossOrigin(baseUrl, pageOrigin);
    return describeError(error, { crossOrigin, pageOrigin, mode, printing });
  }

  update(next: ConnectionSettings): void {
    saveSettings(browserStores(), this.#settingsKey, next);
    this.settings = next;
  }

  forget(): void {
    clearSettings(browserStores(), this.#settingsKey);
    this.settings = DEFAULT_SETTINGS;
  }
}

export const [getConnection, setConnection] = createContext<Connection>();
