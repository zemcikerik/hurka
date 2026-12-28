<script lang="ts" generics="T extends string">
  import type { LucideIcon } from '@lucide/svelte';

  interface Props {
    value: T;
    options: readonly { value: T; label: string; icon: LucideIcon }[];
  }

  let { value = $bindable(), options }: Props = $props();
</script>

<div class="nav nav-tabs">
  {#each options as option (option.value)}
    <button
      type="button"
      class={[
        'nav-link flex-fill flex-sm-grow-0 px-2 px-sm-3 fw-bold',
        option.value === value && 'active',
      ]}
      onclick={() => (value = option.value)}
    >
      <option.icon />
      {option.label}
    </button>
  {/each}
</div>
