import { createContext } from 'svelte';
import { createApiClient } from '../../lib/api/api';
import { describeError, type ErrorDescription } from '../../lib/api/describeError';
import { isCrossOrigin } from '../../lib/connection/baseUrl';
import { DEFAULT_SETTINGS, type ConnectionSettings } from '../../lib/connection/settings';
import {
  browserStores,
  clearSettings,
  loadSettings,
  saveSettings,
} from '../../lib/connection/settingsStorage';

export class Connection {
  readonly pageOrigin = window.location.origin;
  settings = $state.raw(loadSettings(browserStores()));
  readonly api = $derived(createApiClient(this.settings));

  explainError(error: unknown, context?: { printing: boolean }): ErrorDescription {
    const { pageOrigin } = this;
    const crossOrigin = isCrossOrigin(this.settings.baseUrl, pageOrigin);
    return describeError(error, { crossOrigin, pageOrigin, ...context });
  }

  update(next: ConnectionSettings): void {
    saveSettings(browserStores(), next);
    this.settings = next;
  }

  forget(): void {
    clearSettings(browserStores());
    this.settings = DEFAULT_SETTINGS;
  }
}

export const [getConnection, setConnection] = createContext<Connection>();
