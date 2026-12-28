<script lang="ts">
  import Segmented from 'hurka-uniforma/components/fields/Segmented';
  import { ALIGNMENTS } from '../../lib/text/alignment';
  import { unsupportedChars } from '../../lib/text/ascii';
  import type { TextJob, TextMode } from '../../state/content/textJob.svelte';
  import InkDarknessField from './InkDarknessField.svelte';

  let { job, columns }: { job: TextJob; columns: number } = $props();
  const id = $props.id();

  const MODES: { value: TextMode; label: string }[] = [
    { value: 'auto', label: 'Automatic' },
    { value: 'text', label: 'Printer font' },
    { value: 'image', label: 'Image' },
  ];
  const MAX_LISTED_CHARS = 12;

  const displayChar = (ch: string) => {
    if (ch === ' ') {
      return 'space';
    }
    if (/^\s$/u.test(ch) || /\p{M}|\p{Cf}/u.test(ch)) {
      return `U+${(ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`;
    }
    return ch;
  };

  const { state: text, effectiveMode, replacements } = $derived(job);
  const unsupported = $derived.by(() => {
    const chars = unsupportedChars(text.content);
    const listed = chars.slice(0, MAX_LISTED_CHARS).map(displayChar).join(' ');
    return chars.length > MAX_LISTED_CHARS ? `${listed} …` : listed;
  });
</script>

<div class="vstack gap-3">
  <div>
    <div class="d-flex justify-content-between align-items-baseline">
      <label class="form-label" for={id}>Receipt text</label>
      <span class="small text-body-secondary">{job.lines.length} lines at {columns} columns</span>
    </div>
    <textarea
      {id}
      class="form-control font-monospace"
      rows="11"
      spellcheck="false"
      placeholder="Type what the receipt should say"
      bind:value={job.state.content}
    ></textarea>
  </div>

  <div class="d-flex flex-wrap gap-3">
    <Segmented label="Alignment" options={ALIGNMENTS} bind:value={job.state.alignment} />
    <Segmented label="Print as" options={MODES} bind:value={job.state.mode} />
  </div>

  {#if text.mode === 'auto' && effectiveMode === 'image'}
    <div class="alert alert-info m-0">
      Printing as an image to keep {unsupported}. The printer font only has plain ASCII.
      <button
        type="button"
        class="btn btn-link p-0 align-baseline"
        onclick={() => (text.mode = 'text')}
      >
        Use the printer font instead
      </button>
    </div>
  {/if}

  {#if effectiveMode === 'text' && replacements.length > 0}
    <div class="alert alert-warning m-0">
      <div class="mb-1">
        The printer font has no diacritics or special symbols, so these characters will be replaced:
      </div>
      <ul class="list-unstyled d-flex flex-wrap gap-2 column-gap-3">
        {#each replacements as { from, to, count } (from)}
          <li>
            <kbd>{displayChar(from)}</kbd>
            <span>→</span>
            <kbd>{to === '' ? 'removed' : displayChar(to)}</kbd>
            {#if count > 1}<span class="text-body-secondary">×{count}</span>{/if}
          </li>
        {/each}
      </ul>
      <button type="button" class="btn btn-link p-0" onclick={() => (text.mode = 'image')}>
        Keep them by printing as an image
      </button>
    </div>
  {/if}

  {#if effectiveMode === 'text' && job.prepared?.kind === 'raw'}
    <p class="form-text m-0">
      To cut the paper or override the printer reset, the text goes as a raw job. Text jobs cannot
      carry printer commands.
    </p>
  {/if}

  {#if effectiveMode === 'image'}
    <InkDarknessField bind:level={job.state.level} />
  {/if}
</div>
