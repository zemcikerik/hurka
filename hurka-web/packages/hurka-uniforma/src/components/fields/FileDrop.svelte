<script lang="ts">
  import type { Snippet } from 'svelte';
  import Upload from '@lucide/svelte/icons/upload';

  interface Props {
    accept: string;
    title: string;
    hint: string;
    pick: (files: FileList | null | undefined) => File | null;
    onFile: (file: File) => void;
    compact?: boolean;
    children?: Snippet;
  }

  let { accept, title, hint, pick, onFile, compact = false, children }: Props = $props();
  const id = $props.id();
  let over = $state(false);

  const take = (files: FileList | null | undefined) => {
    const file = pick(files);
    if (file) {
      onFile(file);
    }
  };
</script>

<div
  class={['hk-drop', over && 'is-over']}
  ondragover={(e) => {
    e.preventDefault();
    over = true;
  }}
  ondragleave={() => {
    over = false;
  }}
  ondrop={(e) => {
    e.preventDefault();
    over = false;
    take(e.dataTransfer?.files);
  }}
>
  <input
    {id}
    type="file"
    {accept}
    hidden
    onchange={(e) => {
      take(e.currentTarget.files);
      e.currentTarget.value = '';
    }}
  />
  <label
    for={id}
    class={[
      'd-flex align-items-center gap-3 px-3',
      compact ? 'py-2' : 'py-4 justify-content-center',
    ]}
  >
    <Upload size={22} />
    <span>
      <strong>{title}</strong>
      {#if !compact}<span class="d-block small text-body-secondary">{hint}</span>{/if}
    </span>
  </label>
  {@render children?.()}
</div>
