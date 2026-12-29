import { ASCII_CODE_PAGE } from 'hurka-uniforma/lib/spooler/codePages';
import { prepareText } from '../../lib/print/preparePrint';
import { thresholdAsync } from '../../lib/raster/ditherClient';
import { ensureReceiptFont, textDrawing } from '../../lib/raster/textDrawing';
import type { Alignment } from '../../lib/text/alignment';
import { createCharacterSet, unsupportedChars } from '../../lib/text/characterSet';
import { layoutText } from '../../lib/text/textLayout';
import { transliterate } from '../../lib/text/transliteration';
import { AsyncTask } from './asyncTask.svelte';
import { ContentJob } from './contentJob';
import { createDraftState } from './draftState.svelte';

export const PRINTER_CODE_PAGE = '';

export type TextMode = 'auto' | 'text' | 'image';

interface TextState {
  content: string;
  alignment: Alignment;
  mode: TextMode;
  codePage: string;
  level: number;
}

const SAMPLE_TEXT = `RIVIÉRA
Miňo Demovič

2x Klobása s chlebom        9.80
1x Nebíčko v papuľi         4.50
--------------------------------
SPOLU                    14.30 €

Húrka, zavri klapačku a žer!`;

const INITIAL_STATE: TextState = {
  content: SAMPLE_TEXT,
  alignment: 'left',
  mode: 'auto',
  codePage: PRINTER_CODE_PAGE,
  level: 150,
};

const RENDER_DELAY_MS = 150;
const FONT_SAMPLE_CHARS = 200;

export class TextJob extends ContentJob {
  readonly state = createDraftState('text.content', INITIAL_STATE);

  readonly codePageChoice = $derived.by(() => {
    const { codePage } = this.state;
    const known =
      codePage === ASCII_CODE_PAGE ||
      this.settings.printer?.code_pages.some(({ name }) => name === codePage);
    return known ? codePage : PRINTER_CODE_PAGE;
  });

  readonly #codePage = $derived.by(() => {
    const { printer } = this.settings;
    const name = this.codePageChoice || printer?.code_page;
    return printer?.code_pages.find((page) => page.name === name) ?? null;
  });

  readonly #upperCharacters = $derived(this.#codePage?.characters);
  readonly #characters = $derived(createCharacterSet(this.#upperCharacters));
  readonly unsupported = $derived(unsupportedChars(this.state.content, this.#characters));

  readonly #autoMode = $derived(this.unsupported.length === 0 ? 'text' : 'image');
  readonly effectiveMode = $derived(this.state.mode === 'auto' ? this.#autoMode : this.state.mode);
  readonly #asImage = $derived(this.effectiveMode === 'image');
  readonly empty = $derived(this.state.content.trim() === '');

  readonly #printable = $derived(transliterate(this.state.content, this.#characters));
  readonly replacements = $derived(this.#asImage ? [] : this.#printable.replacements);
  readonly #source = $derived(this.#asImage ? this.state.content : this.#printable.text);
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
    return printer && prepareText(this.lines, printer, options, this.#codePage);
  });
}
