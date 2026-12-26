<script lang="ts" module>
  import { createRetryKeys } from 'hurka-uniforma/lib/api/retryKeys';

  const attemptOf = createRetryKeys();
</script>

<script lang="ts">
  import { ApiError, isUnconfirmed } from 'hurka-uniforma/lib/api/apiError';
  import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
  import { getConnection } from 'hurka-uniforma/state/connection/connection';
  import { getNotifications } from 'hurka-uniforma/state/notifications';

  interface Props {
    printer: Printer;
    onChanged: () => void;
  }

  let { printer, onChanged }: Props = $props();

  const connection = getConnection();
  const notifications = getNotifications();
  const { id, paused } = $derived(printer);
  const queuedNote = $derived(
    paused ? `${id} is paused, so it waits until you resume.` : undefined,
  );
  let busy = $state(false);

  const run = async (action: () => Promise<void>) => {
    busy = true;
    try {
      await action();
    } catch (err) {
      const { title, detail } = connection.explainError(err);
      notifications.notify('danger', title, detail);
    } finally {
      busy = false;
      onChanged();
    }
  };

  const togglePaused = async () => {
    const done = paused ? `${id} resumed` : `${id} paused`;
    await connection.api.setPaused(id, !paused);
    notifications.notify('info', done);
  };

  const queue = async (action: 'feed' | 'openDrawer', label: string) => {
    const { api, settings, pageOrigin } = connection;
    const printerId = id;
    const note = queuedNote;
    const attempt = attemptOf([settings.baseUrl || pageOrigin, printerId, action].join(' '));
    attempt.keep();
    try {
      const job = await api[action](printerId, { idempotencyKey: attempt.key });
      attempt.settle();
      if (job.replayed) {
        notifications.notify(
          'info',
          'Already sent',
          `${label} had reached ${printerId} the first time as job ${job.id}, now ${job.status}, so it was not sent again. To repeat it, press the button once more.`,
        );
      } else {
        notifications.notify('info', `${label} queued on ${printerId}`, note);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        attempt.settle();
      }
      if (!isUnconfirmed(err)) {
        throw err;
      }
      const { title, detail } = connection.explainError(err);
      notifications.notify(
        'danger',
        title,
        `${detail} ${label} may have reached ${printerId} all the same. Pressing the button again will not repeat it.`,
      );
    }
  };
</script>

<button
  type="button"
  class={['btn btn-sm', paused ? 'btn-primary' : 'btn-outline-secondary']}
  disabled={busy}
  onclick={() => run(togglePaused)}
>
  {paused ? 'Resume' : 'Pause'}
</button>
<button
  type="button"
  class="btn btn-sm btn-outline-secondary"
  disabled={busy}
  onclick={() => run(() => queue('feed', 'Paper feed'))}
>
  Feed paper
</button>
{#if printer.cash_drawer}
  <button
    type="button"
    class="btn btn-sm btn-outline-secondary"
    disabled={busy}
    onclick={() => run(() => queue('openDrawer', 'Cash drawer'))}
  >
    Open drawer
  </button>
{/if}
