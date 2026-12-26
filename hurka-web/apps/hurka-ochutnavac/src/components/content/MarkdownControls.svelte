<script lang="ts">
  import ImageIcon from '@lucide/svelte/icons/image';
  import X from '@lucide/svelte/icons/x';
  import { errorMessage } from 'hurka-uniforma/lib/util/errorMessage';
  import { decodeImage, firstImage } from '../../lib/raster/imageFile';
  import type { MarkdownJob } from '../../state/content/markdownJob.svelte';
  import InkDarknessField from './InkDarknessField.svelte';

  let { job }: { job: MarkdownJob } = $props();
  const id = $props.id();

  let editor: HTMLTextAreaElement | null = null;
  let fileInput: HTMLInputElement;
  let error = $state<string | null>(null);

  const insertImage = async (file: File) => {
    try {
      const bitmap = await decodeImage(file);
      const selection = editor && ([editor.selectionStart, editor.selectionEnd] as const);
      job.insertImage(bitmap, file.name || 'image', selection);
      error = null;
    } catch (err) {
      error = errorMessage(err);
    }
  };

  const interceptImage = (e: Event, items: DataTransferItemList | FileList | undefined) => {
    const file = firstImage(items);
    if (!file) {
      return;
    }
    e.preventDefault();
    void insertImage(file);
  };
</script>

<div class="vstack gap-3">
  <div>
    <div class="d-flex justify-content-between align-items-end gap-2">
      <label class="form-label" for={id}>Markdown</label>
      <input
        bind:this={fileInput}
        type="file"
        accept="image/*"
        hidden
        onchange={() => {
          const file = firstImage(fileInput.files);
          if (file) {
            void insertImage(file);
          }
          fileInput.value = '';
        }}
      />
      <button
        type="button"
        class="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1 mb-2"
        onclick={() => fileInput.click()}
      >
        <ImageIcon size={16} /> Insert image
      </button>
    </div>
    <textarea
      {id}
      bind:this={editor}
      class="form-control font-monospace"
      rows="14"
      spellcheck="false"
      onpaste={(e) => interceptImage(e, e.clipboardData?.items)}
      ondrop={(e) => interceptImage(e, e.dataTransfer?.files)}
      bind:value={job.state.content}
    ></textarea>
    <small class="form-text">
      Headings, <strong>bold</strong>, <em>italic</em>, lists, quotes, code, rules and tables. Paste
      or drop images into the editor. HTML is shown as text and links print as plain text.
    </small>
  </div>

  {#if error}
    <div class="alert alert-danger m-0">{error}</div>
  {/if}

  {#if job.state.attachments.length > 0}
    <ul class="list-unstyled d-flex flex-wrap gap-2 m-0">
      {#each job.state.attachments as { ref, name } (ref)}
        <li class="d-inline-flex align-items-center gap-2 mw-100 ps-2 bg-body small">
          <code>{ref}</code>
          <span class="text-truncate">{name}</span>
          <button type="button" class="btn btn-link px-2" onclick={() => job.removeAttachment(ref)}>
            <X size={16} />
          </button>
        </li>
      {/each}
    </ul>
  {/if}

  <InkDarknessField bind:level={job.state.level} />
</div>
