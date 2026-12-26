import { onDestroy } from 'svelte';
import { createApiClient } from '../../lib/api/api';
import { describeError } from '../../lib/api/describeError';
import type { AuthConfig } from '../../lib/connection/auth';
import { isCrossOrigin } from '../../lib/connection/baseUrl';
import type { Printer } from '../../lib/spooler/printer';
import { plural } from '../../lib/util/format';
import { getConnection } from './connection.svelte';

export type ConnectionTestResult =
  | { state: 'idle' }
  | { state: 'running' }
  | { state: 'ok'; message: string }
  | { state: 'fail'; title: string; detail: string };

function successMessage(printers: Printer[]): string {
  const count = plural(printers.length, 'printer', 'printers');
  if (printers.length === 0) {
    return `Connected. ${count}.`;
  }
  return `Connected. ${count}: ${printers.map((p) => p.id).join(', ')}.`;
}

export class ConnectionTest {
  readonly #pageOrigin = getConnection().pageOrigin;
  #running: AbortController | undefined;
  result = $state.raw<ConnectionTestResult>({ state: 'idle' });

  constructor() {
    onDestroy(() => this.#running?.abort());
  }

  async run(baseUrl: string, auth: AuthConfig): Promise<void> {
    this.#running?.abort();
    this.#running = new AbortController();
    const { signal } = this.#running;
    this.result = { state: 'running' };
    try {
      const printers = await createApiClient({ baseUrl, auth }).listPrinters({ signal });
      if (!signal.aborted) {
        this.result = { state: 'ok', message: successMessage(printers) };
      }
    } catch (err) {
      if (signal.aborted) {
        return;
      }
      const pageOrigin = this.#pageOrigin;
      const crossOrigin = isCrossOrigin(baseUrl, pageOrigin);
      this.result = { state: 'fail', ...describeError(err, { crossOrigin, pageOrigin }) };
    }
  }

  reset(): void {
    this.#running?.abort();
    this.result = { state: 'idle' };
  }
}
