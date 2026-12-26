<script lang="ts">
  import type { Snippet } from 'svelte';
  import PaperStage from 'hurka-uniforma/components/layout/PaperStage';
  import { TEXT_LINE_DOTS } from '../../lib/print/paperLength';

  interface Props {
    dots: number;
    columns: number;
    feedLines: number;
    feedKey: number;
    long: boolean;
    caption: Snippet;
    children: Snippet;
  }

  let { dots, columns, feedLines, feedKey, long, caption, children }: Props = $props();

  const MARGIN_RATIO = 0.1;

  let measured = $state.raw<DOMRectReadOnly>();
  const available = $derived(measured?.width ?? 0);
  const margin = $derived(Math.round(dots * MARGIN_RATIO));
  const paperWidth = $derived(dots + margin * 2);
  const zoom = $derived(available > 0 ? Math.min(1, available / paperWidth) : 1);
  const feedSpace = $derived(Math.max(1, feedLines) * TEXT_LINE_DOTS * zoom);
</script>

<PaperStage
  width="{paperWidth * zoom}px"
  padding="26px {(margin * zoom).toFixed(2)}px {feedSpace.toFixed(1)}px"
  class="receipt-scroll"
  {long}
  {feedKey}
  {caption}
  bind:contentRect={measured}
>
  <div
    class="position-relative"
    style:width="{dots * zoom}px"
    style:--dots={dots}
    style:--cols={columns}
    style:--zoom={zoom.toFixed(4)}
  >
    {@render children()}
  </div>
</PaperStage>
