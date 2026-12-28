<script lang="ts">
  import RangeField from 'hurka-uniforma/components/fields/RangeField';
  import Segmented from 'hurka-uniforma/components/fields/Segmented';
  import { formatDots } from '../../lib/print/paperLength';
  import { ALIGNMENTS } from '../../lib/text/alignment';
  import type { CodeJob } from '../../state/content/codeJob.svelte';

  interface Props {
    job: CodeJob;
    widthLabel: string;
  }

  let { job, widthLabel }: Props = $props();

  const { state: code, moduleWidth, maxModuleWidth } = $derived(job);
</script>

<Segmented label="Position" options={ALIGNMENTS} bind:value={code.align} />

<RangeField
  label={widthLabel}
  min={1}
  max={maxModuleWidth ?? moduleWidth}
  format={(v) => formatDots(v, 2)}
  bind:value={() => moduleWidth, (width) => (code.moduleWidth = width)}
/>

{#if maxModuleWidth !== null && moduleWidth === 1}
  <div class="alert alert-warning m-0">
    Scanners may not read a code this fine. Use at least 2 dots, or shorten the content if it does
    not fit.
  </div>
{/if}
