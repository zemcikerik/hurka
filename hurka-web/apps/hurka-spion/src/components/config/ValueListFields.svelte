<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { ValueList } from '../../lib/config/config';

  interface Props {
    field: ValueList;
    title: string;
    itemLabel: string;
    placeholder: string;
    values: string[] | null;
    help: Snippet;
    tools?: Snippet<[index: number]>;
    errorAt: (index: number) => string | undefined;
    onChange: (index: number, value: string) => void;
    onAdd: () => void;
    onRemove: (index: number) => void;
  }

  let {
    field,
    title,
    itemLabel,
    placeholder,
    values,
    help,
    tools,
    errorAt,
    onChange,
    onAdd,
    onRemove,
  }: Props = $props();

  let removals = $state(0);

  const remove = (index: number) => {
    removals++;
    onRemove(index);
  };
</script>

<div class="vstack gap-2">
  <div>
    <h4 class="h6 mb-1">{title}</h4>
    <div class="form-text m-0">{@render help()}</div>
  </div>
  {#if values}
    {#each values as value, i}
      <div>
        <div class="input-group input-group-sm">
          <input
            class={['form-control', errorAt(i) !== undefined && 'is-invalid']}
            aria-label="{itemLabel} {i + 1}"
            {placeholder}
            autocapitalize="off"
            autocomplete="off"
            spellcheck="false"
            bind:value={() => value, (next) => onChange(i, next)}
          />
          <button
            type="button"
            class="btn btn-outline-danger"
            aria-label="Remove {itemLabel.toLowerCase()} {i + 1}"
            onclick={() => remove(i)}
          >
            Remove
          </button>
        </div>
        <div class="invalid-feedback d-block">{errorAt(i)}</div>
        {#if tools}
          {#key removals}
            <div class="vstack mt-2">{@render tools(i)}</div>
          {/key}
        {/if}
      </div>
    {/each}
    <button type="button" class="btn btn-sm btn-outline-secondary align-self-start" onclick={onAdd}>
      Add {itemLabel.toLowerCase()}
    </button>
  {:else}
    <p class="m-0">Make <code>{field}</code> a list in the YAML text to edit it here.</p>
  {/if}
</div>
