<script lang="ts">
  import ConnectionProblem from 'hurka-uniforma/components/connection/ConnectionProblem';
  import PrinterStatusLabel from 'hurka-uniforma/components/spooler/PrinterStatusLabel';
  import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
  import { stripeOf } from 'hurka-uniforma/lib/spooler/stripe';
  import { getConnection } from 'hurka-uniforma/state/connection/connection';
  import type { Polling } from 'hurka-uniforma/state/polling/polling';

  interface Props {
    printers: Polling<Printer[]>;
    selectedId: string | null;
    onSelect: (id: string) => void;
    onOpenSettings: () => void;
  }

  let { printers, selectedId, onSelect, onOpenSettings }: Props = $props();

  const connection = getConnection();

  const outdated = $derived(printers.error !== null);

  const queueText = (queued: number | null) => {
    if (queued === null) {
      return 'queue unknown';
    }
    return queued > 0 ? `${queued} queued` : 'none queued';
  };
</script>

{#if printers.loading}
  <div class="hk-printers">
    {#each { length: 2 }}
      <div class="placeholder-glow hk-printer">
        <span class="placeholder col-5"></span>
        <span class="placeholder placeholder-sm col-8"></span>
      </div>
    {/each}
  </div>
{:else if !printers.data}
  <ConnectionProblem error={printers.error} {onOpenSettings} onRetry={() => printers.refresh()} />
{:else if printers.data.length === 0}
  <div class="alert alert-secondary mb-0">Tlačič has no printers configured.</div>
{:else}
  <div class="hk-printers">
    {#each printers.data as printer, i (printer.id)}
      <label class="hk-printer" style:--hk-stripe={stripeOf(i)}>
        <input
          type="radio"
          name="printer"
          class="btn-check"
          value={printer.id}
          checked={printer.id === selectedId}
          onchange={() => onSelect(printer.id)}
        />
        <span class="d-flex flex-wrap align-items-center gap-2">
          <strong class="fs-5 me-auto text-break">{printer.id}</strong>
          <PrinterStatusLabel {printer} {outdated} />
        </span>
        <span class="small text-body-secondary">
          {printer.characters_per_line} columns, {printer.dots_per_line} dots,
          {queueText(printer.queued)}
        </span>
        {#if printer.error && !outdated}
          <span class="d-block small text-danger-emphasis">{printer.error}</span>
        {/if}
      </label>
    {/each}
  </div>
  {#if outdated}
    <p class="small text-warning-emphasis mt-2 mb-0">
      Printer status is unknown: {connection.explainError(printers.error).title}.
    </p>
  {/if}
{/if}
