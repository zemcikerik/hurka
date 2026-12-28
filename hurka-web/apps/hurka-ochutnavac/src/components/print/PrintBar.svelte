<script lang="ts">
  import PrinterIcon from '@lucide/svelte/icons/printer';
  import Spinner from 'hurka-uniforma/components/feedback/Spinner';
  import Facts from 'hurka-uniforma/components/layout/Facts';
  import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
  import { formatBytes, formatLength } from 'hurka-uniforma/lib/util/format';
  import { isTooLarge, type PreparedPrint } from '../../lib/print/preparedPrint';
  import { describeSubmission, type Outcome, type Submission } from '../../lib/print/submission';

  interface Props {
    printer: Printer | null;
    prepared: PreparedPrint | null;
    pending: boolean;
    error: string | null;
    emptyHint: string;
    sending: boolean;
    latest: Submission | undefined;
    latestPaused: boolean;
    onPrint: () => void;
  }

  let {
    printer,
    prepared,
    pending,
    error,
    emptyHint,
    sending,
    latest,
    latestPaused,
    onPrint,
  }: Props = $props();

  const OUTCOME_COLORS: Record<Outcome, string> = {
    completed: 'text-success-emphasis',
    cancelled: 'text-body-secondary',
    failed: 'text-danger-emphasis',
    error: 'text-danger-emphasis',
    unconfirmed: 'text-danger-emphasis',
  };

  const ready = $derived(
    !pending && !error && prepared?.printerId === printer?.id ? prepared : null,
  );
</script>

<div
  class="hk-panel hk-printbar d-flex flex-wrap flex-lg-column align-items-center align-items-lg-stretch gap-3"
>
  <div class="me-auto">
    {#if pending}
      <span class="text-body-secondary d-inline-flex align-items-center gap-2">
        <Spinner /> Preparing…
      </span>
    {:else if error}
      <span class="text-danger-emphasis">{error}</span>
    {:else if !prepared}
      <span class="text-body-secondary">{emptyHint}</span>
    {:else}
      <Facts
        class="d-flex gap-3 gap-sm-4"
        facts={[
          { term: 'Size', value: formatBytes(prepared.bytes) },
          { term: 'Paper', value: `≈ ${formatLength(prepared.lengthMm)}` },
          { term: 'Type', value: prepared.kind === 'text' ? 'Text' : 'Raw ESC/POS', minor: true },
        ]}
      />
    {/if}
  </div>
  {#if prepared && !pending && prepared.warnings.length > 0}
    <ul class="small text-warning-emphasis w-100 m-0 ps-3">
      {#each prepared.warnings as warning (warning)}<li>{warning}</li>{/each}
    </ul>
  {/if}
  <button
    type="button"
    class="btn btn-lg btn-primary ms-auto ms-lg-0"
    disabled={!ready || isTooLarge(ready) || sending}
    onclick={onPrint}
  >
    {#if sending}<Spinner />{:else}<PrinterIcon size={20} />{/if}
    <span class="text-break">{printer ? `Print on ${printer.id}` : 'Print'}</span>
  </button>
  {#if latest}
    <p
      class="small w-100 m-0 {latest.phase === 'finished'
        ? OUTCOME_COLORS[latest.outcome]
        : 'text-body-secondary'}"
    >
      {describeSubmission(latest, latestPaused)}
    </p>
  {/if}
</div>
