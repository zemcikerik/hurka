<script lang="ts">
  import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
  import { plural } from 'hurka-uniforma/lib/util/format';
  import type { PrinterConfig } from '../../lib/config/config';
  import { diffPrinters } from '../../lib/config/configDiff';

  interface Props {
    planned: PrinterConfig[];
    running: Printer[] | null;
  }

  let { planned, running }: Props = $props();

  const changes = $derived(running && diffPrinters(running, planned));
  const jobCount = (queued: number) => plural(queued, 'waiting job', 'waiting jobs');
</script>

<section class="hk-panel small">
  <h3 class="h5">Compared to the running printers</h3>
  {#if !changes}
    <p class="m-0">Connect to Tlačič to compare.</p>
  {:else if changes.length === 0}
    <p class="m-0">The printers are the same.</p>
  {:else}
    <ul class="ps-3">
      {#each changes as change (change.id)}
        <li>
          {#if change.kind === 'added'}
            <strong>{change.id}</strong> is added.
          {:else if change.kind === 'removed'}
            <strong>{change.id}</strong> is removed.
            {#if change.queued}
              <span class="text-danger-emphasis">
                It still has {jobCount(change.queued)}, which stay unprinted until the id is back.
                Cancel them first if nobody needs them.
              </span>
            {/if}
          {:else}
            <strong>{change.id}</strong>
            <ul>
              {#each change.fields as { field, from, to } (field)}
                <li><code>{field}</code> from {from} to {to}</li>
              {/each}
            </ul>
            {#if change.queued}
              <span class="text-body-secondary">
                {jobCount(change.queued)} keep the old encoding.
              </span>
            {/if}
          {/if}
        </li>
      {/each}
    </ul>
    <p class="text-body-secondary m-0">
      To apply this, download the file, put it in place of Tlačič’s own and restart Tlačič. It needs
      access to any new USB device.
    </p>
  {/if}
</section>
