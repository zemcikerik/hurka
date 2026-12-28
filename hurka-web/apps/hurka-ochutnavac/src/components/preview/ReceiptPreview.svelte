<script lang="ts">
  import Spinner from 'hurka-uniforma/components/feedback/Spinner';
  import Segmented from 'hurka-uniforma/components/fields/Segmented';
  import type { ContentKind } from '../../lib/contentKind';
  import { LONG_RECEIPT_MM } from '../../lib/print/preparedPrint';
  import type { MonoBitmap } from '../../lib/raster/bitmap';
  import type { CodeJob } from '../../state/content/codeJob.svelte';
  import type { ImageJob } from '../../state/content/imageJob.svelte';
  import type { MarkdownJob } from '../../state/content/markdownJob.svelte';
  import type { TextJob } from '../../state/content/textJob.svelte';
  import type { PrintSettings } from '../../state/print/printSettings.svelte';
  import BitmapCanvas from './BitmapCanvas.svelte';
  import MarkdownReceipt from './MarkdownReceipt.svelte';
  import ReceiptStage from './ReceiptStage.svelte';

  interface Props {
    kind: ContentKind;
    jobs: {
      text: TextJob;
      image: ImageJob;
      markdown: MarkdownJob;
      barcode: CodeJob;
      qrcode: CodeJob;
    };
    settings: PrintSettings;
    printCount: number;
  }

  let { kind, jobs, settings, printCount }: Props = $props();

  const MARKDOWN_VIEWS = [
    { value: 'dots', label: 'Printed dots' },
    { value: 'layout', label: 'Layout' },
  ] as const;

  let markdownView = $state<(typeof MARKDOWN_VIEWS)[number]['value']>('dots');
  const { dots, columns, feedLines } = $derived(settings);
  const { text, image, markdown } = $derived(jobs);
  const code = $derived(kind === 'barcode' || kind === 'qrcode' ? jobs[kind] : null);
  const { prepared, pending } = $derived(jobs[kind]);
</script>

{#snippet placeholder(message: string)}
  <div class="receipt-empty py-5 text-center font-monospace">{message}</div>
{/snippet}

{#snippet raster(bitmap: MonoBitmap | null)}
  {#if bitmap}
    <BitmapCanvas {bitmap} />
  {:else}
    {@render placeholder('Rendering…')}
  {/if}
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
    {:else}
      {@render raster(text.bitmap)}
    {/if}
  {:else if kind === 'image'}
    {#if !image.source}
      {@render placeholder('Your image appears here')}
    {:else}
      {@render raster(image.bitmap)}
    {/if}
  {:else if code}
    {#if code.empty || (code.error && !code.bitmap)}
      {@render placeholder('Your code appears here')}
    {:else}
      {@render raster(code.bitmap)}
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
    {#if kind === 'markdown'}
      <Segmented size="sm" options={MARKDOWN_VIEWS} bind:value={markdownView} />
    {/if}
  {/snippet}
</ReceiptStage>
