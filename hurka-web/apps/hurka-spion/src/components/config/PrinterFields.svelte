<script lang="ts">
  import { onMount, type ComponentProps } from 'svelte';
  import Segmented from 'hurka-uniforma/components/fields/Segmented';
  import SelectField from 'hurka-uniforma/components/fields/SelectField';
  import Switch from 'hurka-uniforma/components/fields/Switch';
  import TextField from 'hurka-uniforma/components/fields/TextField';
  import PrinterStatusLabel from 'hurka-uniforma/components/spooler/PrinterStatusLabel';
  import { codePageOptions } from 'hurka-uniforma/lib/spooler/codePages';
  import { PAPER_SIZES } from 'hurka-uniforma/lib/spooler/paper';
  import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
  import type { PrinterField } from '../../lib/config/config';
  import type { PrinterForm } from '../../lib/config/configFile';
  import { parseBoolean } from '../../lib/yaml/yamlScalar';
  import CodePageFields from './CodePageFields.svelte';
  import DeviceField from './DeviceField.svelte';

  interface Props {
    index: number;
    values: PrinterForm | null;
    running: Printer | null;
    targeted: boolean;
    unusedUsbDevice: string;
    errorAt: (field: PrinterField) => string | undefined;
    onChange: (field: PrinterField, value: string | boolean) => void;
    codePageList: Omit<ComponentProps<typeof CodePageFields>, 'pages'>;
    onRemove: (() => void) | null;
  }

  let {
    index,
    values,
    running,
    targeted,
    unusedUsbDevice,
    errorAt,
    onChange,
    codePageList,
    onRemove,
  }: Props = $props();

  const PAPERS = Object.entries(PAPER_SIZES).map(([value, size]) => ({
    value,
    label: `${value} mm`,
    columns: String(size.characters_per_line),
    dots: String(size.dots_per_line),
  }));
  const PAPER_OPTIONS = [...PAPERS, { value: 'other', label: 'Other', disabled: true }] as const;

  const paperOf = (values: PrinterForm) =>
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

  const field = (values: PrinterForm, name: PrinterField) => ({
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
    <TextField label="ID" {...field(values, 'id')} />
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
    <CodePageFields pages={values.code_pages} {...codePageList} />
    {#if values.code_pages?.length !== 0 || errorAt('code_page')}
      <SelectField
        label="Default code page"
        options={codePageOptions(values.code_page_choices)}
        error={errorAt('code_page')}
        bind:value={() => values.code_page, (name) => onChange('code_page', name)}
      />
    {/if}
    {#if values.code_pages?.length !== 0 || values.cancel_kanji}
      <Switch
        label="Turn off Chinese and Japanese mode"
        help="If letters with diacritics print as Chinese characters. Other printers can print a dot instead."
        error={errorAt('cancel_kanji')}
        bind:checked={
          () => parseBoolean(values.cancel_kanji) ?? false, (on) => onChange('cancel_kanji', on)
        }
      />
    {/if}
    <Switch
      label="Reset before text jobs"
      help="Only for ESC/POS printers."
      error={errorAt('initialize')}
      bind:checked={
        () => parseBoolean(values.initialize) ?? false, (on) => onChange('initialize', on)
      }
    />
    <Switch
      label="Cash drawer"
      error={errorAt('cash_drawer')}
      bind:checked={
        () => parseBoolean(values.cash_drawer) ?? false, (on) => onChange('cash_drawer', on)
      }
    />
  {:else}
    <p class="mb-0">Edit this entry in the YAML text.</p>
  {/if}
</section>
