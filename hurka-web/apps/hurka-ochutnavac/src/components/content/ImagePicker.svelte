<script lang="ts">
  import X from '@lucide/svelte/icons/x';
  import FileDrop from 'hurka-uniforma/components/fields/FileDrop';
  import { firstImage } from '../../lib/raster/imageFile';
  import type { ImageJob } from '../../state/content/imageJob.svelte';

  let { job }: { job: ImageJob } = $props();

  const { source, outputSize, loadError } = $derived(job);

  const paste = (e: ClipboardEvent) => {
    const { target } = e;
    if (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement) {
      return;
    }
    const file = firstImage(e.clipboardData?.items);
    if (!file) {
      return;
    }
    e.preventDefault();
    void job.load(file, file.name || 'pasted image');
  };
</script>

<svelte:window onpaste={paste} />

<FileDrop
  accept="image/*"
  title="Choose an image"
  hint="or drop it here, or paste with Ctrl+V"
  pick={(files) => firstImage(files) ?? files?.[0] ?? null}
  onFile={(file) => job.load(file, file.name)}
  compact={source !== null}
>
  {#if source}
    {const { name, bitmap } = $derived(source)}
    <div class="d-flex flex-wrap align-items-center gap-2 ps-3 border-top">
      <span class="fw-bold text-truncate mw-100" title={name}>{name}</span>
      <span class="text-body-secondary small">
        {bitmap.width}×{bitmap.height} px
        {#if outputSize}→ {outputSize.width}×{outputSize.height} dots{/if}
      </span>
      <button type="button" class="btn btn-link px-2 ms-auto" onclick={() => job.remove()}>
        <X />
      </button>
    </div>
  {/if}
</FileDrop>
{#if loadError}
  <div class="alert alert-danger m-0">{loadError}</div>
{/if}
