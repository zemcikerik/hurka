<script lang="ts" generics="T">
  import type { Snippet } from 'svelte';

  interface Props {
    field: string;
    title: string;
    itemLabel: string;
    help: string;
    items: T[] | null;
    max?: number;
    entry: Snippet<[item: T, index: number]>;
    onAdd: () => void;
    onRemove: (index: number) => void;
  }

  let {
    field,
    title,
    itemLabel,
    help,
    items,
    max = Infinity,
    entry,
    onAdd,
    onRemove,
  }: Props = $props();
</script>

<div class="vstack gap-2">
  <div>
    <h4 class="h6 mb-1">{title}</h4>
    <div class="form-text m-0">{help}</div>
  </div>
  {#if items}
    {#each items as item, i}
      <div class="vstack gap-2 p-3 bg-body">
        {@render entry(item, i)}
        <button
          type="button"
          class="btn btn-sm btn-outline-danger align-self-start"
          aria-label="Remove {itemLabel} {i + 1}"
          onclick={() => onRemove(i)}
        >
          Remove
        </button>
      </div>
    {/each}
    <button
      type="button"
      class="btn btn-sm btn-outline-secondary align-self-start"
      disabled={items.length >= max}
      onclick={onAdd}
    >
      Add {itemLabel}
    </button>
  {:else}
    <p class="m-0">Make <code>{field}</code> a list in the YAML text to edit it here.</p>
  {/if}
</div>
