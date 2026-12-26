<script lang="ts">
  import RangeField from 'hurka-uniforma/components/fields/RangeField';

  let { level = $bindable() }: { level: number } = $props();

  const describeLevel = (level: number) => {
    if (level < 130) {
      return 'Light';
    }
    if (level > 175) {
      return 'Bold';
    }
    return 'Normal';
  };
</script>

<RangeField
  label="Ink darkness"
  min={90}
  max={220}
  step={5}
  format={describeLevel}
  bind:value={level}
/>
