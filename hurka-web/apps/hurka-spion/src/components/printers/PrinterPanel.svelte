<script lang="ts">
  import JobsTable from 'hurka-uniforma/components/spooler/JobsTable';
  import PrinterStatusLabel from 'hurka-uniforma/components/spooler/PrinterStatusLabel';
  import type { Job } from 'hurka-uniforma/lib/spooler/job';
  import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
  import { plural } from 'hurka-uniforma/lib/util/format';
  import { queueOf } from '../../lib/queue/queue';
  import PrinterControls from './PrinterControls.svelte';
  import PrinterFacts from './PrinterFacts.svelte';
  import QueuePaper from './QueuePaper.svelte';

  interface Props {
    printer: Printer;
    stripe: string;
    jobs: Job[] | null;
    now: number;
    onChanged: () => void;
    onConfigure: () => void;
  }

  let { printer, stripe, jobs, now, onChanged, onConfigure }: Props = $props();

  const queue = $derived(queueOf(printer, jobs ?? []));
  const { finished } = $derived(queue);
  const failed = $derived(finished.filter((job) => job.status === 'failed').length);
</script>

<section class="row g-0" data-printer={printer.id}>
  <div class="col-lg-7 hk-panel vstack gap-3">
    <header class="d-flex flex-wrap align-items-center gap-2 column-gap-3">
      <h3 class="m-0 text-break">{printer.id}</h3>
      <PrinterStatusLabel {printer} />
      <div class="sp-printer-actions d-flex flex-wrap gap-2 ms-sm-auto">
        <PrinterControls {printer} {onChanged} />
        <button type="button" class="btn btn-sm btn-outline-secondary" onclick={onConfigure}>
          Edit configuration
        </button>
      </div>
    </header>
    {#if printer.error}<p class="fw-bold text-danger-emphasis m-0">{printer.error}</p>{/if}
    <PrinterFacts {printer} last={finished[0]} />
    {#if finished.length > 0}
      <details>
        <summary class="fw-bold mb-2">
          {plural(finished.length, 'finished job', 'finished jobs')}{#if failed > 0}
            <span class="text-danger-emphasis">, {failed} failed</span>
          {/if}
        </summary>
        <JobsTable jobs={finished} detail="kind" {onChanged} />
      </details>
    {/if}
  </div>
  <div class="col-lg-5" style:--hk-stripe={stripe}>
    <QueuePaper {printer} {queue} loading={jobs === null} {now} {onChanged} />
  </div>
</section>
