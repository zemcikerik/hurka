<script lang="ts">
  import RotateCw from '@lucide/svelte/icons/rotate-cw';
  import RangeField from 'hurka-uniforma/components/fields/RangeField';
  import Segmented from 'hurka-uniforma/components/fields/Segmented';
  import Switch from 'hurka-uniforma/components/fields/Switch';
  import { DOTS_PER_MM } from 'hurka-uniforma/lib/spooler/resolution';
  import type { Rotation } from '../../lib/raster/imageDrawing';
  import { ALIGNMENTS } from '../../lib/text/alignment';
  import { MIN_IMAGE_WIDTH, type ImageJob } from '../../state/content/imageJob.svelte';

  interface Props {
    job: ImageJob;
    dots: number;
  }

  let { job, dots }: Props = $props();
  const id = $props.id();

  const MIN_HEIGHT_LIMIT = 8;
  const DEFAULT_HEIGHT_LIMIT = 800;

  const { state: image } = $derived(job);
</script>

<div class="d-flex flex-wrap gap-3">
  <Segmented
    label="Width"
    options={[
      { value: 'full', label: `Full (${dots} dots)` },
      { value: 'custom', label: 'Custom' },
    ]}
    bind:value={
      () => image.sizing,
      (sizing) => {
        image.sizing = sizing;
        image.width = Math.min(image.width, dots);
      }
    }
  />
  <Segmented
    label="Position"
    options={ALIGNMENTS.map((a) => ({ ...a, disabled: image.sizing === 'full' }))}
    bind:value={image.align}
  />
  <div>
    <span class="form-label d-block">Rotation</span>
    <button
      type="button"
      class="btn btn-outline-secondary d-flex align-items-center gap-2"
      onclick={() => (image.rotation = ((image.rotation + 90) % 360) as Rotation)}
    >
      <RotateCw />
      {image.rotation}°
    </button>
  </div>
</div>

{#if image.sizing === 'custom'}
  <RangeField
    label="Image width"
    min={MIN_IMAGE_WIDTH}
    max={dots}
    step={8}
    format={(v) => `${v} dots (${(v / DOTS_PER_MM).toFixed(0)} mm)`}
    bind:value={() => Math.min(image.width, dots), (width) => (image.width = width)}
  />
{/if}

<div class="row g-3 align-items-end">
  <div class="col-sm-6">
    <Switch
      label="Limit height"
      bind:checked={
        () => image.maxHeight !== null,
        (limited) => (image.maxHeight = limited ? DEFAULT_HEIGHT_LIMIT : null)
      }
    />
  </div>
  {#if image.maxHeight !== null}
    <div class="col-sm-6">
      <label class="form-label" for="{id}-maxh">Maximum height (dots)</label>
      <input
        id="{id}-maxh"
        type="number"
        class="form-control"
        min={MIN_HEIGHT_LIMIT}
        step="8"
        bind:value={
          () => image.maxHeight,
          (height) => (image.maxHeight = Math.max(MIN_HEIGHT_LIMIT, Math.floor(height ?? 0)))
        }
      />
    </div>
  {/if}
</div>
