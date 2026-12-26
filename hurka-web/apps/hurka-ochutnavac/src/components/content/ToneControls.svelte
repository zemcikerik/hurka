<script lang="ts">
  import RangeField from 'hurka-uniforma/components/fields/RangeField';
  import { NEUTRAL_ADJUSTMENTS, type Adjustments } from '../../lib/raster/adjustments';
  import Switch from 'hurka-uniforma/components/fields/Switch';

  let { adjustments = $bindable() }: { adjustments: Adjustments } = $props();
</script>

<div>
  <div class="d-flex justify-content-between align-items-center mb-2">
    <h3 class="h6 m-0">Tone</h3>
    <button
      type="button"
      class="btn btn-sm btn-link p-0"
      onclick={() => (adjustments = NEUTRAL_ADJUSTMENTS)}
    >
      Reset
    </button>
  </div>
  <div class="row g-3">
    <div class="col-sm-6">
      <RangeField label="Brightness" min={-100} max={100} bind:value={adjustments.brightness} />
    </div>
    <div class="col-sm-6">
      <RangeField label="Contrast" min={-100} max={100} bind:value={adjustments.contrast} />
    </div>
    <div class="col-sm-6">
      <RangeField
        label="Gamma"
        min={0.2}
        max={3}
        step={0.05}
        format={(v) => v.toFixed(2)}
        bind:value={adjustments.gamma}
      />
    </div>
    <div class="col-sm-6 d-flex align-items-center">
      <Switch label="Invert (white on black)" bind:checked={adjustments.invert} />
    </div>
  </div>
</div>
