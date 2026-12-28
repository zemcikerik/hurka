<script lang="ts">
  import ConnectionProblem from 'hurka-uniforma/components/connection/ConnectionProblem';
  import Spinner from 'hurka-uniforma/components/feedback/Spinner';
  import { stripeOf } from 'hurka-uniforma/lib/spooler/stripe';
  import { getConnection } from 'hurka-uniforma/state/connection/connection';
  import type { Spooler } from 'hurka-uniforma/state/spooler/spooler';
  import { overviewOf } from '../../lib/queue/overview';
  import PrinterPanel from './PrinterPanel.svelte';

  interface Props {
    spooler: Spooler;
    onOpenSettings: () => void;
    onConfigure: (printerId: string) => void;
  }

  let { spooler, onOpenSettings, onConfigure }: Props = $props();

  const CLOCK_MS = 5000;

  const connection = getConnection();
  const { printers, jobs } = $derived(spooler);
  const pollError = $derived(printers.error ?? jobs.error);
  const refresh = () => spooler.refresh();

  let now = $state(Date.now());
  $effect(() => {
    const timer = window.setInterval(() => {
      now = Date.now();
    }, CLOCK_MS);
    return () => window.clearInterval(timer);
  });
</script>

{#if printers.loading}
  <p class="text-body-secondary"><Spinner /> Loading printers…</p>
{:else if !printers.data}
  <ConnectionProblem error={printers.error} {onOpenSettings} onRetry={refresh} />
{:else}
  {const overview = $derived(overviewOf(printers.data))}
  <section>
    <h2 class={['display-6 m-0', overview.trouble && 'text-danger-emphasis']}>
      {overview.headline}
    </h2>
    {#if overview.detail}
      <p class="text-body-secondary m-0">{overview.detail}</p>
    {/if}
  </section>
  {#if pollError !== null}
    <div class="alert alert-warning mb-0">
      This may be out of date: {connection.explainError(pollError).title}.
    </div>
  {/if}
  {#each printers.data as printer, i (printer.id)}
    <PrinterPanel
      {printer}
      stripe={stripeOf(i)}
      jobs={jobs.data}
      {now}
      onChanged={refresh}
      onConfigure={() => onConfigure(printer.id)}
    />
  {/each}
{/if}
