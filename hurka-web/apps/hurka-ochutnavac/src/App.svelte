<script lang="ts">
  import ConnectionDialog from 'hurka-uniforma/components/connection/ConnectionDialog';
  import ToastStack from 'hurka-uniforma/components/feedback/ToastStack';
  import AppHeader from 'hurka-uniforma/components/layout/AppHeader';
  import { connectionStatus } from 'hurka-uniforma/lib/connection/connectionStatus';
  import { readPref, writePref } from 'hurka-uniforma/lib/prefs/prefs';
  import { stripeOf } from 'hurka-uniforma/lib/spooler/stripe';
  import { errorMessage } from 'hurka-uniforma/lib/util/errorMessage';
  import { Spooler } from 'hurka-uniforma/state/spooler/spooler';
  import icon from './assets/icon.png';
  import BarcodeControls from './components/content/BarcodeControls.svelte';
  import ContentTabs from './components/content/ContentTabs.svelte';
  import ImageControls from './components/content/ImageControls.svelte';
  import MarkdownControls from './components/content/MarkdownControls.svelte';
  import QrCodeControls from './components/content/QrCodeControls.svelte';
  import TextControls from './components/content/TextControls.svelte';
  import MarkdownReceipt from './components/preview/MarkdownReceipt.svelte';
  import ReceiptPreview from './components/preview/ReceiptPreview.svelte';
  import JobsPanel from './components/print/JobsPanel.svelte';
  import PrintBar from './components/print/PrintBar.svelte';
  import PrinterPicker from './components/print/PrinterPicker.svelte';
  import PrintOptionsPanel from './components/print/PrintOptionsPanel.svelte';
  import { readContentKind, type ContentKind } from './lib/contentKind';
  import { BarcodeJob } from './state/content/barcodeJob.svelte';
  import { ImageJob } from './state/content/imageJob.svelte';
  import { MarkdownJob } from './state/content/markdownJob.svelte';
  import { QrCodeJob } from './state/content/qrCodeJob.svelte';
  import { TextJob } from './state/content/textJob.svelte';
  import { PrintQueue } from './state/print/printQueue.svelte';
  import { PrintSettings } from './state/print/printSettings.svelte';

  const spooler = new Spooler();
  const { printers } = spooler;
  const queue = new PrintQueue(() => spooler.jobs.data);

  let kind = $state(readContentKind());
  let selectedId = $state(readPref('printer'));
  let showSettings = $state(false);
  let printCount = $state(0);

  const printer = $derived(
    printers.data?.find((p) => p.id === selectedId) ?? printers.data?.[0] ?? null,
  );
  const stripe = $derived(stripeOf(printers.data?.findIndex((p) => p.id === printer?.id) ?? 0));
  const settings = new PrintSettings(() => printer);
  const latestPaused = $derived(
    printers.data?.find((p) => p.id === queue.latest?.printer)?.paused ?? false,
  );

  const jobs = {
    text: new TextJob(settings),
    image: new ImageJob(settings),
    markdown: new MarkdownJob(settings),
    barcode: new BarcodeJob(settings),
    qrcode: new QrCodeJob(settings),
  };
  const { prepared, pending, error } = $derived(jobs[kind]);

  const selectKind = (next: ContentKind) => {
    kind = next;
    writePref('kind', next);
  };
  const selectPrinter = (id: string) => {
    selectedId = id;
    writePref('printer', id);
  };
  const openSettings = () => {
    showSettings = true;
  };

  const print = async () => {
    if (!prepared) {
      return;
    }
    printCount++;
    if (await queue.submit(prepared)) {
      spooler.refresh();
    }
  };
</script>

<AppHeader
  title="Húrka Ochutnávač"
  picture={icon}
  connection={connectionStatus(printers.data, printers.error)}
  onOpenSettings={openSettings}
/>
<main class="container-xxl px-3 px-md-4 hk-main">
  <div class="row g-4 mb-5">
    <div class="col-lg-7">
      <section class="mb-3">
        <PrinterPicker
          {printers}
          selectedId={printer?.id ?? null}
          onSelect={selectPrinter}
          onOpenSettings={openSettings}
        />
      </section>

      <section>
        <ContentTabs {kind} onChange={selectKind}>
          {#if kind === 'text'}
            <TextControls job={jobs.text} {printer} />
          {:else if kind === 'image'}
            <ImageControls job={jobs.image} dots={settings.dots} />
          {:else if kind === 'markdown'}
            <MarkdownControls job={jobs.markdown} />
          {:else if kind === 'barcode'}
            <BarcodeControls job={jobs.barcode} />
          {:else}
            <QrCodeControls job={jobs.qrcode} />
          {/if}
          <PrintOptionsPanel {printer} bind:options={settings.options} />
        </ContentTabs>
      </section>
    </div>

    <aside class="col-lg-5">
      <div class="sticky-lg-top" style:--hk-stripe={stripe}>
        <ReceiptPreview {kind} {jobs} {settings} {printCount} />
        <PrintBar
          {printer}
          {prepared}
          {pending}
          error={error ? errorMessage(error) : null}
          sending={queue.sending}
          latest={queue.latest}
          {latestPaused}
          onPrint={print}
        />
      </div>
    </aside>
  </div>

  <JobsPanel jobs={spooler.jobs} printerId={printer?.id ?? null} />
</main>

{#if kind === 'markdown'}
  <div class="receipt-raster-host">
    <MarkdownReceipt
      html={jobs.markdown.html}
      dots={settings.dots}
      bind:element={jobs.markdown.host}
    />
  </div>
{/if}

{#if showSettings}
  <ConnectionDialog onClosed={() => (showSettings = false)} />
{/if}
<ToastStack />
