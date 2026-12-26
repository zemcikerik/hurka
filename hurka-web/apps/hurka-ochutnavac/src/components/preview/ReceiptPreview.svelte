<script lang="ts">
  import Spinner from 'hurka-uniforma/components/feedback/Spinner';
  import Segmented from 'hurka-uniforma/components/fields/Segmented';
  import type { ContentKind } from '../../lib/contentKind';
  import { LONG_RECEIPT_MM } from '../../lib/print/preparedPrint';
  import type { ImageJob } from '../../state/content/imageJob.svelte';
  import type { MarkdownJob } from '../../state/content/markdownJob.svelte';
  import type { TextJob } from '../../state/content/textJob.svelte';
  import type { PrintSettings } from '../../state/print/printSettings.svelte';
  import BitmapCanvas from './BitmapCanvas.svelte';
  import MarkdownReceipt from './MarkdownReceipt.svelte';
  import ReceiptStage from './ReceiptStage.svelte';

  interface Props {
    kind: ContentKind;
    jobs: { text: TextJob; image: ImageJob; markdown: MarkdownJob };
    settings: PrintSettings;
    printCount: number;
  }

  let { kind, jobs, settings, printCount }: Props = $props();

  const MARKDOWN_VIEWS = [
    { value: 'dots', label: 'Printed dots' },
    { value: 'layout', label: 'Layout' },
  ] as const;

  let markdownView = $state<(typeof MARKDOWN_VIEWS)[number]['value']>('dots');
  const { printer, dots, columns, feedLines } = $derived(settings);
  const { text, image, markdown } = $derived(jobs);
  const { prepared, pending } = $derived(jobs[kind]);
</script>

{#snippet placeholder(message: string)}
  <div class="receipt-empty py-5 text-center font-monospace">{message}</div>
{/snippet}

<ReceiptStage
  {dots}
  {columns}
  {feedLines}
  feedKey={printCount}
  long={prepared !== null && prepared.lengthMm > LONG_RECEIPT_MM}
>
  {#if kind === 'text'}
    {#if text.empty}
      {@render placeholder('Your text appears here')}
    {:else if text.effectiveMode === 'text'}
      <pre class="receipt-text">{text.lines.join('\n')}</pre>
    {:else if text.bitmap}
      <BitmapCanvas bitmap={text.bitmap} />
    {:else}
      {@render placeholder('Rendering…')}
    {/if}
  {:else if kind === 'image'}
    {#if !image.source}
      {@render placeholder('Your image appears here, dot for dot')}
    {:else if image.bitmap}
      <BitmapCanvas bitmap={image.bitmap} />
    {:else}
      {@render placeholder('Rendering…')}
    {/if}
  {:else if markdown.empty}
    {@render placeholder('Your Markdown appears here')}
  {:else if markdownView === 'dots' && markdown.bitmap}
    <BitmapCanvas bitmap={markdown.bitmap} />
  {:else}
    <MarkdownReceipt html={markdown.html} {dots} />
  {/if}
  {#if pending}
    <div
      class="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-white bg-opacity-50"
    >
      <Spinner />
    </div>
  {/if}

  {#snippet caption()}
    <span class="d-inline-flex flex-wrap justify-content-center align-items-center gap-2">
      <span>{printer ? `${printer.id}: ` : ''}{columns} columns, {dots} dots wide</span>
      {#if kind === 'markdown'}
        <Segmented size="sm" options={MARKDOWN_VIEWS} bind:value={markdownView} />
      {/if}
    </span>
  {/snippet}
</ReceiptStage>
