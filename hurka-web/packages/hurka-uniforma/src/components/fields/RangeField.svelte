<script lang="ts">
  interface Props {
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    format?: (value: number) => string;
  }

  let { label, value = $bindable(), min, max, step = 1, format = String }: Props = $props();
  const id = $props.id();
  const shown = $derived(format(value));
</script>

<div>
  <div class="d-flex justify-content-between align-items-baseline">
    <label class="form-label mb-1" for={id}>{label}</label>
    <output for={id} class="small text-body-secondary">{shown}</output>
  </div>
  <input {id} type="range" class="form-range d-block" {min} {max} {step} bind:value />
</div>
