<script lang="ts">
  import { isTerminal, type Job, type JobStatus } from '../../lib/spooler/job';
  import { jobKindLabel } from '../../lib/spooler/jobKind';
  import { formatTime } from '../../lib/util/format';
  import { JobCanceller } from '../../state/spooler/jobCanceller.svelte';

  interface Props {
    jobs: Job[];
    detail: 'printer' | 'kind';
    onChanged: () => void;
  }

  let { jobs, detail, onChanged }: Props = $props();

  const STATUS_BADGE: Record<JobStatus, { label: string; colors: string }> = {
    queued: { label: 'Queued', colors: 'bg-secondary-subtle text-secondary-emphasis' },
    printing: { label: 'Printing', colors: 'bg-warning-subtle text-warning-emphasis' },
    completed: { label: 'Completed', colors: 'bg-success-subtle text-success-emphasis' },
    failed: { label: 'Failed', colors: 'bg-danger-subtle text-danger-emphasis' },
    cancelled: { label: 'Cancelled', colors: 'bg-light-subtle text-body-secondary' },
  };

  const canceller = new JobCanceller(() => onChanged());
</script>

<div class="table-responsive">
  <table class="table align-middle mb-0">
    <thead class="small">
      <tr>
        <th>Job</th>
        <th>{detail === 'printer' ? 'Printer' : 'Kind'}</th>
        <th>Status</th>
        <th>Submitted</th>
        <th></th>
      </tr>
    </thead>
    <tbody>
      {#each jobs as job (job.id)}
        {const badge = $derived(STATUS_BADGE[job.status])}
        {const cancelling = $derived(canceller.isCancelling(job))}
        <tr data-job-id={job.id}>
          <td class="fw-bold">#{job.id}</td>
          <td>{detail === 'printer' ? job.printer : jobKindLabel(job.kind)}</td>
          <td>
            <span class="badge {badge.colors}">{badge.label}</span>
            {#if job.error}<div class="small text-danger-emphasis">{job.error}</div>{/if}
          </td>
          <td class="text-body-secondary">
            <time datetime={job.created_at}>{formatTime(job.created_at)}</time>
          </td>
          <td class="text-end">
            {#if !isTerminal(job.status)}
              <button
                type="button"
                class="btn btn-sm btn-outline-danger"
                disabled={cancelling}
                onclick={() => canceller.cancel(job)}
              >
                {cancelling ? 'Cancelling…' : 'Cancel'}
              </button>
            {/if}
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>
