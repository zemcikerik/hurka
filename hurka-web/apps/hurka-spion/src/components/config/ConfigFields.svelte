<script lang="ts">
  import TextField from 'hurka-uniforma/components/fields/TextField';
  import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
  import { addPrinter, unusedUsbDevice } from '../../lib/config/addPrinter';
  import { MAX_PRINTERS } from '../../lib/config/config';
  import { removeItem, setValue, type TextChange } from '../../lib/config/configEdit';
  import type { ConfigForm } from '../../lib/config/configFile';
  import type { Path, Problem } from '../../lib/yaml/problem';
  import PrinterFields from './PrinterFields.svelte';

  interface Props {
    form: ConfigForm;
    problems: Problem[];
    running: Printer[] | null;
    targetId: string | null;
    onEdit: (change: TextChange) => void;
  }

  let { form, problems, running, targetId, onEdit }: Props = $props();

  const { port, printers, extendable } = $derived(form);
  const freeUsbDevice = $derived(unusedUsbDevice(printers));

  const set = (path: Path, value: string | boolean) =>
    onEdit((text) => setValue(text, path, value));
  const errorAt = (...path: Path) =>
    problems.find((p) => path.every((key, i) => p.path[i] === key))?.message;
</script>

<div class="vstack gap-3">
  {#each printers as printer, i}
    <PrinterFields
      index={i}
      values={printer}
      running={running?.find((p) => p.id === printer?.id) ?? null}
      targeted={targetId !== null && printer?.id === targetId}
      unusedUsbDevice={freeUsbDevice}
      errorAt={(field) => errorAt('printers', i, field)}
      onChange={(field, value) => set(['printers', i, field], value)}
      onRemove={
        printers.length > 1 ? () => onEdit((text) => removeItem(text, ['printers', i])) : null
      }
    />
  {/each}
  {#if !extendable}
    <p class="hk-panel mb-0">
      Make <code>printers</code> a list in the YAML text to add printers here.
    </p>
  {/if}
  <button
    type="button"
    class="btn btn-outline-secondary"
    disabled={!extendable || printers.length >= MAX_PRINTERS}
    onclick={() => onEdit((text) => addPrinter(text, printers))}
  >
    Add printer
  </button>
  <section class="hk-panel">
    <h3 class="h5">Server</h3>
    <TextField
      label="Port"
      numeric
      value={port}
      error={errorAt('port')}
      onChange={(value) => set(['port'], value)}
    />
  </section>
</div>
