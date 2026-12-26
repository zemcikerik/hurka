import { untrack } from 'svelte';
import { ApiError, isUnconfirmed } from 'hurka-uniforma/lib/api/apiError';
import { createRetryKeys } from 'hurka-uniforma/lib/api/retryKeys';
import type { Job } from 'hurka-uniforma/lib/spooler/job';
import { getConnection, type Connection } from 'hurka-uniforma/state/connection/connection';
import { getNotifications } from 'hurka-uniforma/state/notifications';
import { fingerprint } from '../../lib/print/fingerprint';
import type { PreparedPrint } from '../../lib/print/preparedPrint';
import { isSameJob, progressOf, type Progress, type Submission } from '../../lib/print/submission';

const MAX_SUBMISSIONS = 20;

export class PrintQueue {
  readonly #connection = getConnection();
  readonly #notifications = getNotifications();
  readonly #attempt = createRetryKeys();
  #nextKey = 1;
  #submissions = $state.raw<Submission[]>([]);

  readonly latest = $derived(this.#submissions[0]);
  readonly sending = $derived(this.#submissions.some((s) => s.phase === 'sending'));

  constructor(getJobs: () => readonly Job[] | null) {
    $effect(() => {
      const jobs = getJobs();
      const { api } = this.#connection;
      if (!jobs) {
        return;
      }
      const controller = new AbortController();
      untrack(() => {
        for (const submission of this.#submissions) {
          void this.#track(submission, jobs, api, controller.signal);
        }
      });
      return () => controller.abort();
    });
  }

  async submit(prepared: PreparedPrint): Promise<boolean> {
    const { api } = this.#connection;
    const { label, printerId: printer } = prepared;
    const key = this.#nextKey++;
    const submission: Submission = { key, label, printer, phase: 'sending' };
    this.#submissions = [submission, ...this.#submissions].slice(0, MAX_SUBMISSIONS);

    const attempt = this.#attempt(fingerprint(prepared));
    const { key: idempotencyKey } = attempt;
    try {
      const { replayed, ...job } =
        prepared.kind === 'text'
          ? await api.submitText(printer, prepared.text, { idempotencyKey })
          : await api.submitRaw(printer, prepared.data, { idempotencyKey });
      attempt.settle();
      if (replayed) {
        this.#notifications.notify(
          'info',
          'Already sent',
          `${label} had reached ${printer} the first time, so it was not sent again. To get another copy, print once more.`,
        );
      }
      this.#follow(submission, job);
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        attempt.settle();
      }
      const unconfirmed = isUnconfirmed(err);
      if (unconfirmed) {
        attempt.keep();
      }
      const { title, detail } = this.#connection.explainError(err, { printing: true });
      this.#update(key, { phase: 'finished', outcome: unconfirmed ? 'unconfirmed' : 'error' });
      this.#notifications.notify('danger', title, detail);
      return false;
    }
  }

  async #track(
    submission: Submission,
    jobs: readonly Job[],
    api: Connection['api'],
    signal: AbortSignal,
  ): Promise<void> {
    if (submission.phase !== 'tracking') {
      return;
    }
    const { key, job: known } = submission;
    try {
      const job =
        jobs.find((listed) => isSameJob(listed, known)) ?? (await api.getJob(known.id, { signal }));
      if (signal.aborted) {
        return;
      }
      if (isSameJob(job, known)) {
        this.#follow(submission, job);
      } else {
        this.#update(key, { phase: 'lost' });
      }
    } catch (err) {
      const gone = err instanceof ApiError && err.kind === 'not_found';
      if (gone && !signal.aborted) {
        this.#update(key, { phase: 'lost' });
      }
    }
  }

  #update(key: number, progress: Progress): void {
    this.#submissions = this.#submissions.map((s) =>
      s.key === key ? { key, label: s.label, printer: s.printer, ...progress } : s,
    );
  }

  #follow({ key, label, printer }: Submission, job: Job): void {
    const progress = progressOf(job);
    this.#update(key, progress);
    if (progress.phase !== 'finished') {
      return;
    }
    switch (progress.outcome) {
      case 'completed':
        this.#notifications.notify('success', `Printed on ${printer}`, `${label} completed.`);
        break;
      case 'failed':
        this.#notifications.notify(
          'danger',
          `Print failed on ${printer}`,
          job.error || `${label} failed. Check the printer.`,
        );
        break;
      case 'cancelled':
        this.#notifications.notify(
          'warning',
          `Print cancelled on ${printer}`,
          `${label} was cancelled.`,
        );
        break;
    }
  }
}
