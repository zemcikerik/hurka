import { prepareText } from '../../lib/print/preparePrint';
import { thresholdAsync } from '../../lib/raster/ditherClient';
import { ensureReceiptFont, textDrawing } from '../../lib/raster/textDrawing';
import type { Alignment } from '../../lib/text/alignment';
import { isAsciiSafe } from '../../lib/text/ascii';
import { layoutText } from '../../lib/text/textLayout';
import { transliterate } from '../../lib/text/transliteration';
import { AsyncTask } from './asyncTask.svelte';
import { ContentJob } from './contentJob';
import { createDraftState } from './draftState.svelte';

export type TextMode = 'auto' | 'text' | 'image';

interface TextState {
  content: string;
  alignment: Alignment;
  mode: TextMode;
  level: number;
}

// TODO
const SAMPLE_TEXT = `HURKA BISTRO
Masná 12, Brno

2x Jitrnice s chlebem    138.00
1x Kyselé zelí            35.00
1x Pivo desítka           42.00
--------------------------------
CELKEM                 215.00 Kč

Děkujeme a přijďte zas!`;

const INITIAL_STATE: TextState = {
  content: SAMPLE_TEXT,
  alignment: 'left',
  mode: 'auto',
  level: 150,
};

const RENDER_DELAY_MS = 150;
const FONT_SAMPLE_CHARS = 200;

export class TextJob extends ContentJob {
  readonly state = createDraftState('text.content', INITIAL_STATE);

  readonly #autoMode = $derived(isAsciiSafe(this.state.content) ? 'text' : 'image');
  readonly effectiveMode = $derived(this.state.mode === 'auto' ? this.#autoMode : this.state.mode);
  readonly #asImage = $derived(this.effectiveMode === 'image');
  readonly empty = $derived(this.state.content.trim() === '');
  readonly raw = $derived(!this.#asImage && this.settings.options.cut);

  readonly #ascii = $derived(transliterate(this.state.content));
  readonly replacements = $derived(this.#asImage ? [] : this.#ascii.replacements);
  readonly #source = $derived(this.#asImage ? this.state.content : this.#ascii.text);
  readonly lines = $derived(layoutText(this.#source, this.settings.columns, this.state.alignment));

  readonly #rendered = new AsyncTask(() => {
    if (!this.#asImage || this.empty) {
      return null;
    }
    const { content, level } = this.state;
    const { dots, columns } = this.settings;
    const drawing = textDrawing(this.lines, { dotsPerLine: dots, columns });
    return async (signal) => {
      await ensureReceiptFont(content.slice(0, FONT_SAMPLE_CHARS));
      return thresholdAsync(drawing, level, signal);
    };
  }, RENDER_DELAY_MS);
  readonly bitmap = $derived(this.#rendered.value);
  readonly error = $derived(this.#rendered.error);
  readonly pending = $derived(
    this.#asImage && !this.empty && this.rasterPending(this.#rendered.pending),
  );

  readonly prepared = $derived.by(() => {
    if (this.empty) {
      return null;
    }
    if (this.#asImage) {
      return this.prepareRaster('Text receipt (image)');
    }
    const { printer, options } = this.settings;
    return printer && prepareText(this.lines, printer, options);
  });
}
