import { getConnection } from '../connection/connection.svelte';
import { Polling } from '../polling/polling.svelte';
import { followSpoolerEvents } from './spoolerEvents.svelte';

const POLL_MS = 3000;
const LIVE_POLL_MS = 30_000;

export class Spooler {
  readonly #connection = getConnection();
  #live = $state(false);
  readonly #intervalMs = $derived(this.#live ? LIVE_POLL_MS : POLL_MS);

  readonly printers = new Polling(
    () => this.#connection.api.listPrinters,
    () => this.#intervalMs,
  );
  readonly jobs = new Polling(
    () => this.#connection.api.listJobs,
    () => this.#intervalMs,
  );

  constructor() {
    followSpoolerEvents(
      (name) => {
        this.printers.invalidate();
        if (name !== 'printer') {
          this.jobs.invalidate();
        }
      },
      (live) => {
        this.#live = live;
      },
    );
  }

  refresh(): void {
    this.printers.refresh();
    this.jobs.refresh();
  }
}
