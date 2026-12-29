<script lang="ts">
  import Segmented from 'hurka-uniforma/components/fields/Segmented';
  import SelectField from 'hurka-uniforma/components/fields/SelectField';
  import { codePageLabel, codePageOptions } from 'hurka-uniforma/lib/spooler/codePages';
  import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
  import { plural } from 'hurka-uniforma/lib/util/format';
  import { ALIGNMENTS } from '../../lib/text/alignment';
  import {
    PRINTER_CODE_PAGE,
    type TextJob,
    type TextMode,
  } from '../../state/content/textJob.svelte';
  import InkDarknessField from './InkDarknessField.svelte';

  let { job, printer }: { job: TextJob; printer: Printer | null } = $props();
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
  const codePages = $derived.by(() => {
    if (!printer || printer.code_pages.length === 0) {
      return null;
    }
    const { code_page, code_pages } = printer;
    return [
      { value: PRINTER_CODE_PAGE, label: `Like Tlačič: ${codePageLabel(code_page, code_pages)}` },
      ...codePageOptions(code_pages),
    ];
  });
  const unsupported = $derived.by(() => {
    const chars = job.unsupported;
    const listed = chars.slice(0, MAX_LISTED_CHARS).map(displayChar).join(' ');
    return chars.length > MAX_LISTED_CHARS ? `${listed} …` : listed;
  });
</script>

<div class="vstack gap-3">
  <div>
    <div class="d-flex justify-content-between align-items-baseline">
      <label class="form-label" for={id}>Receipt text</label>
      <span class="small text-body-secondary">{plural(job.lines.length, 'line', 'lines')}</span>
    </div>
    <textarea
      {id}
      class="form-control font-monospace"
      rows="11"
      spellcheck="false"
      bind:value={job.state.content}
    ></textarea>
  </div>

  <div class="d-flex flex-wrap gap-3">
    <Segmented label="Alignment" options={ALIGNMENTS} bind:value={job.state.alignment} />
    <Segmented label="Print as" options={MODES} bind:value={job.state.mode} />
  </div>

  {#if text.mode !== 'image' && codePages}
    <SelectField
      label="Code page"
      options={codePages}
      bind:value={() => job.codePageChoice, (name) => (text.codePage = name)}
    />
  {/if}

  {#if text.mode === 'auto' && effectiveMode === 'image'}
    <div class="alert alert-info m-0">
      Printing as an image to keep {unsupported}.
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
      <div class="mb-1">These characters will be replaced:</div>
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

  {#if effectiveMode === 'image'}
    <InkDarknessField bind:level={job.state.level} />
  {/if}
</div>
