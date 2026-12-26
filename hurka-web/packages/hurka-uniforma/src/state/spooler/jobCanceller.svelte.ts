import { SvelteSet } from 'svelte/reactivity';
import { ApiError } from '../../lib/api/apiError';
import type { Job } from '../../lib/spooler/job';
import { getConnection } from '../connection/connection.svelte';
import { getNotifications } from '../notifications.svelte';

export class JobCanceller {
  readonly #connection = getConnection();
  readonly #notifications = getNotifications();
  readonly #cancelling = new SvelteSet<string>();
  readonly #onChanged: () => void;

  constructor(onChanged: () => void) {
    this.#onChanged = onChanged;
  }

  isCancelling({ id }: Job): boolean {
    return this.#cancelling.has(id);
  }

  async cancel({ id }: Job): Promise<void> {
    this.#cancelling.add(id);
    let stopping = false;
    try {
      stopping = (await this.#connection.api.cancelJob(id)).status === 'printing';
      if (stopping) {
        this.#notifications.notify(
          'info',
          `Stopping job ${id}`,
          'The printer finishes what it has received.',
        );
      } else {
        this.#notifications.notify('info', `Job ${id} cancelled`);
      }
    } catch (err) {
      if (err instanceof ApiError && err.kind === 'conflict') {
        this.#notifications.notify(
          'warning',
          `Job ${id} already finished`,
          'It finished before it could be cancelled.',
        );
      } else {
        const { title, detail } = this.#connection.explainError(err);
        this.#notifications.notify('danger', title, detail);
      }
    } finally {
      if (!stopping) {
        this.#cancelling.delete(id);
      }
      this.#onChanged();
    }
  }
}
