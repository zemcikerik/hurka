<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { ClassValue } from 'svelte/elements';

  interface Props {
    width: string;
    padding: string;
    long?: boolean;
    feedKey?: number;
    class?: ClassValue;
    contentRect?: DOMRectReadOnly;
    caption: Snippet;
    children: Snippet;
  }

  let {
    width,
    padding,
    long = false,
    feedKey = 0,
    class: className,
    contentRect = $bindable(),
    caption,
    children,
  }: Props = $props();
</script>

<div class="hk-stage h-100 px-3 pb-3 overflow-hidden" data-bs-theme="light" style:--width={width}>
  <div bind:contentRect></div>
  <div class="hk-slot"></div>
  <div class={['hk-paper-wrap', className]}>
    {#key feedKey}
      <div class={['hk-paper', feedKey > 0 && 'is-feeding', long && 'is-long']} style:padding>
        {@render children()}
      </div>
    {/key}
  </div>
  <div class="small text-center mt-3">{@render caption()}</div>
</div>
