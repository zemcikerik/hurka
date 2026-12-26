<script lang="ts">
  import RangeField from 'hurka-uniforma/components/fields/RangeField';
  import SelectField from 'hurka-uniforma/components/fields/SelectField';
  import { DITHER_LABELS, type DitherAlgorithm } from '../../lib/dither/algorithms';
  import type { ImageJob } from '../../state/content/imageJob.svelte';
  import ImageLayoutControls from './ImageLayoutControls.svelte';
  import ImagePicker from './ImagePicker.svelte';
  import ToneControls from './ToneControls.svelte';

  interface Props {
    job: ImageJob;
    dots: number;
  }

  let { job, dots }: Props = $props();

  const DITHERS = Object.entries(DITHER_LABELS).map(([value, label]) => ({
    value: value as DitherAlgorithm,
    label,
  }));

  const { state: image } = $derived(job);
</script>

<div class="vstack gap-3">
  <ImagePicker {job} />
  <ImageLayoutControls {job} {dots} />

  <ToneControls bind:adjustments={image.adjustments} />

  <div class="row g-3">
    <div class="col-sm-6">
      <SelectField label="Dithering" options={DITHERS} bind:value={image.algorithm} />
    </div>
    {#if image.algorithm === 'threshold'}
      <div class="col-sm-6">
        <RangeField label="Threshold" min={1} max={254} bind:value={image.level} />
      </div>
    {/if}
  </div>
</div>
