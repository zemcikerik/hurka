<script lang="ts">
  import type { StorageMode } from '../../lib/connection/settings';

  let { storage = $bindable() }: { storage: StorageMode } = $props();
  const id = $props.id();

  const STORAGE_MODES: { value: StorageMode; label: string }[] = [
    { value: 'session', label: 'For this browser tab only (cleared when the tab closes)' },
    { value: 'local', label: 'Remember on this device' },
  ];
</script>

<fieldset class="mb-4">
  <legend class="form-label">Keep credentials</legend>
  {#each STORAGE_MODES as { value, label } (value)}
    <div class="form-check">
      <input
        id="{id}-{value}"
        type="radio"
        class="form-check-input"
        name={id}
        {value}
        bind:group={storage}
      />
      <label class="form-check-label" for="{id}-{value}">{label}</label>
    </div>
  {/each}
</fieldset>
