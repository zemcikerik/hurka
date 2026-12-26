<script lang="ts">
  import X from '@lucide/svelte/icons/x';
  import PaperStage from 'hurka-uniforma/components/layout/PaperStage';
  import { QUEUE_LIMIT } from 'hurka-uniforma/lib/api/limits';
  import { jobKindLabel } from 'hurka-uniforma/lib/spooler/jobKind';
  import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
  import { formatTime } from 'hurka-uniforma/lib/util/format';
  import { JobCanceller } from 'hurka-uniforma/state/spooler/jobCanceller';
  import { formatAge } from '../../lib/queue/formatAge';
  import type { PrinterQueue } from '../../lib/queue/queue';

  interface Props {
    printer: Printer;
    queue: PrinterQueue;
    loading: boolean;
    now: number;
    onChanged: () => void;
  }

  let { printer, queue, loading, now, onChanged }: Props = $props();

  const NEARLY_FULL = 0.8 * QUEUE_LIMIT;

  const SLOT_OVERHANG_PX = 24;
  const PX_PER_DOT = 0.68;

  const canceller = new JobCanceller(() => onChanged());
  const { printing, waiting } = $derived(queue);
  const jobs = $derived(printing ? [printing, ...waiting] : waiting);
  const nearlyFull = $derived((printer.queued ?? 0) >= NEARLY_FULL);

  const queueText = $derived.by(() => {
    const { queued } = printer;
    if (queued === null) {
      return 'Tlačič is too busy to count the queue.';
    }
    if (queued === 0) {
      return 'Queue empty';
    }
    const oldest = waiting[0];
    const age = oldest ? `, the oldest for ${formatAge(oldest.created_at, now)}` : '';
    return `${queued} waiting${age}`;
  });
</script>

<PaperStage
  width="calc(min(100%, max(15rem, {printer.dots_per_line * PX_PER_DOT +
  SLOT_OVERHANG_PX}px)) - {SLOT_OVERHANG_PX}px)"
  padding="1rem 0.9rem"
  long={nearlyFull}
>
  {#if jobs.length === 0}
    <p class="small text-body-secondary mb-1">
      {loading ? 'Loading the queue…' : 'Nothing to print.'}
    </p>
  {:else if printer.paused}
    <p class="small text-body-secondary mb-1">
      {printing
        ? 'Paused. Only the job being printed still finishes.'
        : 'Paused. These print after you resume.'}
    </p>
  {/if}
  {#if nearlyFull}
    <p class="small text-body-secondary mb-1">
      Almost full: Tlačič refuses jobs beyond {QUEUE_LIMIT} waiting.
    </p>
  {/if}
  {#if jobs.length > 0}
    <ol class="sp-slips list-unstyled m-0">
      {#each jobs as job (job.id)}
        {const cancelling = $derived(canceller.isCancelling(job))}
        <li
          class={[
            'sp-slip d-flex align-items-center gap-2 small',
            job.status === 'printing' && 'fw-bold',
          ]}
          data-job-id={job.id}
        >
          <strong>#{job.id}</strong>
          <span class="me-auto">
            {#if job.status === 'printing'}
              {cancelling ? 'Stopping…' : 'Printing now'}
            {:else}
              {jobKindLabel(job.kind)}
            {/if}
          </span>
          <time class="text-body-secondary" datetime={job.created_at}>
            {formatTime(job.created_at)}
          </time>
          <button
            type="button"
            class="btn btn-sm btn-link link-secondary"
            disabled={cancelling}
            onclick={() => canceller.cancel(job)}
            title="Cancel this job"
          >
            <X size={14} />
          </button>
        </li>
      {/each}
    </ol>
  {/if}
  {#snippet caption()}{queueText}{/snippet}
</PaperStage>
