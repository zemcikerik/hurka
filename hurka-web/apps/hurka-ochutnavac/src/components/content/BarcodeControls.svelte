<script lang="ts">
  import RangeField from 'hurka-uniforma/components/fields/RangeField';
  import SelectField from 'hurka-uniforma/components/fields/SelectField';
  import Switch from 'hurka-uniforma/components/fields/Switch';
  import TextField from 'hurka-uniforma/components/fields/TextField';
  import { errorMessage } from 'hurka-uniforma/lib/util/errorMessage';
  import { BARCODE_FORMATS, type BarcodeFormat } from '../../lib/code/barcode';
  import { formatDots } from '../../lib/print/paperLength';
  import type { BarcodeJob } from '../../state/content/barcodeJob.svelte';
  import CodeLayoutControls from './CodeLayoutControls.svelte';

  let { job }: { job: BarcodeJob } = $props();

  const FORMATS = Object.entries(BARCODE_FORMATS).map(([value, { label }]) => ({
    value: value as BarcodeFormat,
    label,
  }));

  const { state: barcode, inputError } = $derived(job);
</script>

<div class="vstack gap-3">
  <SelectField label="Type" options={FORMATS} bind:value={barcode.format} />
  <TextField
    label="Content"
    value={barcode.content}
    error={inputError ? errorMessage(inputError) : undefined}
    help={BARCODE_FORMATS[barcode.format].rule}
    onChange={(content) => (barcode.content = content)}
  />
  <CodeLayoutControls {job} widthLabel="Bar width" />
  <RangeField
    label="Bar height"
    min={24}
    max={240}
    step={8}
    format={formatDots}
    bind:value={barcode.height}
  />
  <Switch label="Print the content below" bind:checked={barcode.showText} />
</div>
