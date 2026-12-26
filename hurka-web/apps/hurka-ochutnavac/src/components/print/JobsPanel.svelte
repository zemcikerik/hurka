<script lang="ts">
  import RefreshCw from '@lucide/svelte/icons/refresh-cw';
  import Spinner from 'hurka-uniforma/components/feedback/Spinner';
  import Segmented from 'hurka-uniforma/components/fields/Segmented';
  import JobsTable from 'hurka-uniforma/components/spooler/JobsTable';
  import { isTerminal, type Job } from 'hurka-uniforma/lib/spooler/job';
  import { getConnection } from 'hurka-uniforma/state/connection/connection';
  import type { Polling } from 'hurka-uniforma/state/polling/polling';

  interface Props {
    jobs: Polling<Job[]>;
    printerId: string | null;
  }

  let { jobs, printerId }: Props = $props();

  const MAX_FINISHED = 40;

  const connection = getConnection();
  let scope = $state<'printer' | 'all'>('printer');

  const shown = $derived.by(() => {
    const inScope = (jobs.data ?? []).filter((job) => scope === 'all' || job.printer === printerId);
    const finished = inScope.filter((job) => isTerminal(job.status)).slice(0, MAX_FINISHED);
    return inScope.filter((job) => !isTerminal(job.status) || finished.includes(job));
  });
  const emptyScope = $derived(scope === 'printer' && printerId ? ` for ${printerId}` : '');
  const refresh = () => jobs.refresh();
</script>

<section>
  <div class="d-flex flex-wrap align-items-center gap-2 column-gap-sm-3 mb-3">
    <h2 class="h5 m-0">Recent jobs</h2>
    <Segmented
      size="sm"
      options={[
        { value: 'printer', label: printerId ? `${printerId} only` : 'This printer' },
        { value: 'all', label: 'All printers' },
      ]}
      bind:value={scope}
    />
    <button type="button" class="btn btn-link p-1 ms-auto" onclick={refresh} title="Refresh jobs">
      <RefreshCw />
    </button>
  </div>

  {#if jobs.error !== null}
    <p class="small text-danger-emphasis">
      Could not load jobs: {connection.explainError(jobs.error).title}.
    </p>
  {/if}

  {#if jobs.loading}
    <div class="text-body-secondary small py-3"><Spinner /> Loading jobs…</div>
  {:else if shown.length === 0}
    <p class="hk-panel text-body-secondary">
      No recent jobs{emptyScope}. Print something and it shows up here.
    </p>
  {:else}
    <JobsTable jobs={shown} detail="printer" onChanged={refresh} />
  {/if}
</section>
