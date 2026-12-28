import { codeDrawing, maxModuleWidth, type CodeSymbol } from '../../lib/raster/codeDrawing';
import { thresholdAsync } from '../../lib/raster/ditherClient';
import { ensureReceiptFont } from '../../lib/raster/textDrawing';
import type { Alignment } from '../../lib/text/alignment';
import { AsyncTask } from './asyncTask.svelte';
import { ContentJob } from './contentJob';

export interface CodeState {
  content: string;
  align: Alignment;
  moduleWidth: number;
}

interface EncodedCode {
  symbol: CodeSymbol | null;
  maxModuleWidth: number | null;
  error: unknown;
}

const RENDER_DELAY_MS = 60;
const INK_LEVEL = 150;

export abstract class CodeJob extends ContentJob {
  abstract readonly state: CodeState;
  protected abstract readonly label: string;
  protected abstract encode(): CodeSymbol;

  readonly empty = $derived.by(() => this.state.content.trim() === '');

  readonly #encoded = $derived.by((): EncodedCode => {
    if (this.empty) {
      return { symbol: null, maxModuleWidth: null, error: null };
    }
    try {
      const symbol = this.encode();
      const maxWidth = maxModuleWidth(symbol, this.settings.dots);
      if (maxWidth === 0) {
        throw new Error('This is too long for the width of the paper.');
      }
      return { symbol, maxModuleWidth: maxWidth, error: null };
    } catch (error) {
      return { symbol: null, maxModuleWidth: null, error };
    }
  });
  readonly maxModuleWidth = $derived(this.#encoded.maxModuleWidth);
  readonly moduleWidth = $derived.by(() =>
    Math.min(this.state.moduleWidth, this.maxModuleWidth ?? Infinity),
  );
  readonly inputError = $derived(this.#encoded.error);

  readonly #rendered = new AsyncTask(() => {
    const { symbol } = this.#encoded;
    if (!symbol) {
      return null;
    }
    const drawing = codeDrawing(symbol, {
      dotsPerLine: this.settings.dots,
      align: this.state.align,
      moduleWidth: this.moduleWidth,
    });
    return async (signal) => {
      if (symbol.text) {
        await ensureReceiptFont(symbol.text);
      }
      return thresholdAsync(drawing, INK_LEVEL, signal);
    };
  }, RENDER_DELAY_MS);
  readonly bitmap = $derived(this.#rendered.value);
  readonly error = $derived(this.inputError ?? this.#rendered.error);
  readonly pending = $derived(!this.empty && this.rasterPending(this.#rendered.pending));

  readonly prepared = $derived.by(() => this.prepareRaster(this.label));
}
