<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { bitmapRows, bitmapToRgba, type MonoBitmap } from '../../lib/raster/bitmap';

  interface Props {
    bitmap: MonoBitmap;
  }

  let { bitmap }: Props = $props();

  const INK = [31, 38, 32, 255] as const;
  const TRANSPARENT = [0, 0, 0, 0] as const;

  const TILE_ROWS = 2048;

  function draw(canvas: HTMLCanvasElement, tile: MonoBitmap) {
    const { width, height } = tile;
    const dots = new OffscreenCanvas(width, height);
    const pixels = bitmapToRgba(tile, INK, TRANSPARENT);
    dots.getContext('2d')?.putImageData(new ImageData(pixels, width, height), 0, 0);

    const scale = Math.min(1, (canvas.clientWidth * window.devicePixelRatio) / width);
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    ctx.imageSmoothingEnabled = scale < 1;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(dots, 0, 0, canvas.width, canvas.height);
  }

  function drawWhileVisible(tile: MonoBitmap): Attachment<HTMLCanvasElement> {
    return (canvas) => {
      const resized = new ResizeObserver(() => draw(canvas, tile));
      const scrolled = new IntersectionObserver((entries) => {
        if (entries.at(-1)?.isIntersecting) {
          resized.observe(canvas);
        } else {
          resized.disconnect();
          canvas.width = 0;
        }
      });
      scrolled.observe(canvas);
      return () => {
        scrolled.disconnect();
        resized.disconnect();
      };
    };
  }
</script>

<div class="receipt-bitmap">
  {#each { length: Math.ceil(bitmap.height / TILE_ROWS) }, i}
    {const tile = $derived(bitmapRows(bitmap, i * TILE_ROWS, TILE_ROWS))}
    <canvas
      style:aspect-ratio="{tile.width} / {tile.height}"
      {@attach drawWhileVisible(tile)}
    ></canvas>
  {/each}
</div>
