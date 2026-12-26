import { DEFAULT_PAPER } from 'hurka-uniforma/lib/spooler/paper';
import { errorMessage } from 'hurka-uniforma/lib/util/errorMessage';
import type { DitherAlgorithm } from '../../lib/dither/algorithms';
import { NEUTRAL_ADJUSTMENTS, type Adjustments } from '../../lib/raster/adjustments';
import { rasterizeAsync } from '../../lib/raster/ditherClient';
import {
  imageDrawing,
  scaledSize,
  type ImageLayout,
  type Rotation,
} from '../../lib/raster/imageDrawing';
import { decodeImage } from '../../lib/raster/imageFile';
import type { Alignment } from '../../lib/text/alignment';
import type { PrintSettings } from '../print/printSettings.svelte';
import { AsyncTask } from './asyncTask.svelte';
import { ContentJob } from './contentJob';

interface ImageSource {
  bitmap: ImageBitmap;
  name: string;
}

interface ImageState {
  sizing: 'full' | 'custom';
  width: number;
  align: Alignment;
  rotation: Rotation;
  maxHeight: number | null;
  adjustments: Adjustments;
  algorithm: DitherAlgorithm;
  level: number;
}

const INITIAL_STATE: ImageState = {
  sizing: 'full',
  width: DEFAULT_PAPER.dots_per_line,
  align: 'center',
  rotation: 0,
  maxHeight: null,
  adjustments: NEUTRAL_ADJUSTMENTS,
  algorithm: 'floyd-steinberg',
  level: 128,
};

const RENDER_DELAY_MS = 60;
export const MIN_IMAGE_WIDTH = 8;

export class ImageJob extends ContentJob {
  readonly state = $state(INITIAL_STATE);
  #source = $state.raw<ImageSource | null>(null);
  #loading = $state(false);
  #loadError = $state.raw<string | null>(null);
  #selection = 0;

  readonly #width = $derived(
    this.state.sizing === 'full'
      ? this.settings.dots
      : Math.min(this.settings.dots, Math.max(MIN_IMAGE_WIDTH, this.state.width)),
  );
  readonly #layout: ImageLayout = $derived({
    dotsPerLine: this.settings.dots,
    width: this.#width,
    align: this.state.align,
    rotation: this.state.rotation,
    maxHeight: this.state.maxHeight,
  });
  readonly outputSize = $derived.by(() => {
    const source = this.#source;
    return source && scaledSize(source.bitmap.width, source.bitmap.height, this.#layout);
  });

  readonly #rendered = new AsyncTask(() => {
    const source = this.#source;
    const { algorithm, level } = this.state;
    if (!source) {
      return null;
    }
    const drawing = imageDrawing(source.bitmap, this.#layout);
    const adjustments = $state.snapshot(this.state.adjustments);
    return (signal) => rasterizeAsync(drawing, { adjustments, algorithm, level }, signal);
  }, RENDER_DELAY_MS);
  readonly bitmap = $derived(this.#rendered.value);
  readonly error = $derived(this.#rendered.error);
  readonly pending = $derived(
    this.#loading || (this.#source !== null && this.rasterPending(this.#rendered.pending)),
  );

  readonly prepared = $derived.by(() => {
    const label = this.#source ? `Image ${this.#source.name}` : 'Image';
    return this.prepareRaster(label);
  });

  constructor(settings: PrintSettings) {
    super(settings);
    $effect(() => {
      const bitmap = this.#source?.bitmap;
      return () => bitmap?.close();
    });
  }

  get source(): ImageSource | null {
    return this.#source;
  }

  get loadError(): string | null {
    return this.#loadError;
  }

  async load(file: Blob, name: string): Promise<void> {
    const selection = ++this.#selection;
    this.#loading = true;
    this.#loadError = null;
    try {
      const bitmap = await decodeImage(file);
      if (selection !== this.#selection) {
        bitmap.close();
        return;
      }
      this.#source = { bitmap, name };
    } catch (err) {
      if (selection !== this.#selection) {
        return;
      }
      this.#source = null;
      this.#loadError = errorMessage(err);
    }
    this.#loading = false;
  }

  remove(): void {
    this.#selection++;
    this.#source = null;
    this.#loading = false;
    this.#loadError = null;
  }
}
