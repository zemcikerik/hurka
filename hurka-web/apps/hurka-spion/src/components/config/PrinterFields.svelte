<script lang="ts">
  import { onMount } from 'svelte';
  import Segmented from 'hurka-uniforma/components/fields/Segmented';
  import Switch from 'hurka-uniforma/components/fields/Switch';
  import TextField from 'hurka-uniforma/components/fields/TextField';
  import PrinterStatusLabel from 'hurka-uniforma/components/spooler/PrinterStatusLabel';
  import { PAPER_SIZES } from 'hurka-uniforma/lib/spooler/paper';
  import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
  import type { PrinterField } from '../../lib/config/config';
  import { parseBoolean } from '../../lib/yaml/yamlScalar';
  import DeviceField from './DeviceField.svelte';

  type Values = Record<PrinterField, string>;

  interface Props {
    index: number;
    values: Values | null;
    running: Printer | null;
    targeted: boolean;
    unusedUsbDevice: string;
    errorAt: (field: PrinterField) => string | undefined;
    onChange: (field: PrinterField, value: string | boolean) => void;
    onRemove: (() => void) | null;
  }

  let { index, values, running, targeted, unusedUsbDevice, errorAt, onChange, onRemove }: Props =
    $props();

  const PAPERS = Object.entries(PAPER_SIZES).map(([value, size]) => ({
    value,
    label: `${value} mm`,
    columns: String(size.characters_per_line),
    dots: String(size.dots_per_line),
  }));
  const PAPER_OPTIONS = [...PAPERS, { value: 'other', label: 'Other', disabled: true }] as const;

  const paperOf = (values: Values) =>
    PAPERS.find((p) => p.columns === values.characters_per_line && p.dots === values.dots_per_line)
      ?.value ?? 'other';

  const changePaper = (value: string) => {
    const paper = PAPERS.find((p) => p.value === value);
    if (!paper) {
      return;
    }
    onChange('characters_per_line', paper.columns);
    onChange('dots_per_line', paper.dots);
  };

  const field = (values: Values, name: PrinterField) => ({
    value: values[name],
    error: errorAt(name),
    onChange: (value: string) => onChange(name, value),
  });

  const name = $derived(values?.id || `Printer ${index + 1}`);

  let title: HTMLHeadingElement;
  onMount(() => {
    if (targeted) {
      title.scrollIntoView({ block: 'center' });
    }
  });
</script>

<section class="hk-panel vstack gap-3">
  <header class="d-flex flex-wrap align-items-center gap-3">
    <h3 class="m-0 text-break" bind:this={title}>{name}</h3>
    {#if running}<PrinterStatusLabel printer={running} />{/if}
    {#if onRemove}
      <button type="button" class="btn btn-sm btn-outline-danger ms-auto" onclick={onRemove}>
        Remove
      </button>
    {/if}
  </header>
  {#if values}
    <TextField label="ID" help="Part of the API address of this printer" {...field(values, 'id')} />
    <DeviceField {unusedUsbDevice} {...field(values, 'device')} />
    <Segmented
      label="Paper"
      options={PAPER_OPTIONS}
      bind:value={() => paperOf(values), changePaper}
    />
    <div class="row row-cols-sm-3 align-items-end g-3">
      <TextField label="Characters per line" numeric {...field(values, 'characters_per_line')} />
      <TextField label="Dots per line" numeric {...field(values, 'dots_per_line')} />
      <TextField label="Feed after text, lines" numeric {...field(values, 'feed_lines')} />
    </div>
    <Switch
      label="Reset before text jobs"
      help="Sends ESC @. Only for printers known to understand ESC/POS."
      error={errorAt('initialize')}
      bind:checked={
        () => parseBoolean(values.initialize) ?? false, (on) => onChange('initialize', on)
      }
    />
    <Switch
      label="Cash drawer"
      help="A drawer is wired to the printer’s kick-out connector."
      error={errorAt('cash_drawer')}
      bind:checked={
        () => parseBoolean(values.cash_drawer) ?? false, (on) => onChange('cash_drawer', on)
      }
    />
  {:else}
    <p class="mb-0">Edit this entry in the YAML text.</p>
  {/if}
</section>
