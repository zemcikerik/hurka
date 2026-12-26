<script lang="ts">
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

  const run = async (action: Promise<unknown>, done: string, note?: string) => {
    busy = true;
    try {
      await action;
      notifications.notify('info', done, note);
    } catch (err) {
      const { title, detail } = connection.explainError(err);
      notifications.notify('danger', title, detail);
    } finally {
      busy = false;
      onChanged();
    }
  };
</script>

<button
  type="button"
  class={['btn btn-sm', paused ? 'btn-primary' : 'btn-outline-secondary']}
  disabled={busy}
  onclick={() =>
    run(connection.api.setPaused(id, !paused), paused ? `${id} resumed` : `${id} paused`)
  }
>
  {paused ? 'Resume' : 'Pause'}
</button>
<button
  type="button"
  class="btn btn-sm btn-outline-secondary"
  disabled={busy}
  onclick={() => run(connection.api.feed(id), `Paper feed queued on ${id}`, queuedNote)}
>
  Feed paper
</button>
{#if printer.cash_drawer}
  <button
    type="button"
    class="btn btn-sm btn-outline-secondary"
    disabled={busy}
    onclick={() => run(connection.api.openDrawer(id), `Cash drawer queued on ${id}`, queuedNote)}
  >
    Open drawer
  </button>
{/if}
