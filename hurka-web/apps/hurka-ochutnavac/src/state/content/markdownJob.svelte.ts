import {
  processAttachment,
  type Attachment,
  type AttachmentSource,
} from '../../lib/markdown/attachment';
import { imageMarkdown, insertBlock, unusedImageRef } from '../../lib/markdown/markdownImage';
import { thresholdAsync } from '../../lib/raster/ditherClient';
import { decodeImage } from '../../lib/raster/imageFile';
import { AsyncTask } from './asyncTask.svelte';
import { ContentJob } from './contentJob';
import { createDraftState } from './draftState.svelte';

interface MarkdownState {
  content: string;
  attachments: AttachmentSource[];
  level: number;
}

const SAMPLE_MARKDOWN = `# Hlásenie o obede

**Por. Karol Húrka**, hladný od rána.

## Zaistené dôkazy
- Klobása *(vystrekla na košeľu)*
- Pleťová maska *(zjedená)*
- Čoro-moro

> Pri premýšľaní veľmi rýchlo vytrávi.

| Riviéra u Miňa | € |
|:--|--:|
| Nebíčko v papuľi | 4,50 |
| Psia klobása | 2,20 |

---
\`Kpt. Nagy\`, 23. 12. 2026`;

const INITIAL_STATE: MarkdownState = { content: SAMPLE_MARKDOWN, attachments: [], level: 150 };

const HTML_DELAY_MS = 80;
const RASTER_DELAY_MS = 450;

export class MarkdownJob extends ContentJob {
  #nextAttachment = 1;
  #decoding = $state(0);
  readonly state = createDraftState('markdown.content', INITIAL_STATE);
  host = $state.raw<HTMLElement | null>(null);

  readonly empty = $derived(this.state.content.trim() === '');

  readonly #attachments = new AsyncTask((): ((signal: AbortSignal) => Promise<Attachment[]>) => {
    const sources = [...this.state.attachments];
    const { dots } = this.settings;
    return (signal) =>
      Promise.all(sources.map((source) => processAttachment(source, dots, signal)));
  });

  readonly #html = new AsyncTask(() => {
    if (!this.host) {
      return null;
    }
    const { content } = this.state;
    const attachments = this.#attachments.value ?? [];
    return async () => {
      const [{ renderMarkdown }, { sanitizeHtml }] = await Promise.all([
        import('../../lib/markdown/renderMarkdown'),
        import('../../lib/markdown/sanitizeHtml'),
      ]);
      return sanitizeHtml(renderMarkdown(content, attachments));
    };
  }, HTML_DELAY_MS);
  readonly html = $derived(this.#html.value ?? '');

  readonly #raster = new AsyncTask(() => {
    const { host } = this;
    const { dots } = this.settings;
    const { level } = this.state;
    if (this.empty || this.#html.pending || this.#html.value === null || !host) {
      return null;
    }
    return async (signal) => {
      const { rasterizeElement } = await import('../../lib/markdown/rasterizeElement');
      return thresholdAsync(await rasterizeElement(host, dots), level, signal);
    };
  }, RASTER_DELAY_MS);
  readonly bitmap = $derived(this.#raster.value);
  readonly error = $derived(this.#raster.error ?? this.#html.error ?? this.#attachments.error);
  readonly pending = $derived(
    this.#decoding > 0 ||
      (!this.empty && this.rasterPending(this.#attachments.pending || this.#raster.pending)),
  );

  readonly prepared = $derived(this.prepareRaster('Markdown receipt'));

  async insertImage(
    file: File,
    getSelection: () => readonly [start: number, end: number] | null,
  ): Promise<void> {
    this.#decoding++;
    try {
      const bitmap = await decodeImage(file);
      this.#insertBitmap(bitmap, file.name || 'image', getSelection());
    } finally {
      this.#decoding--;
    }
  }

  #insertBitmap(
    bitmap: ImageBitmap,
    name: string,
    selection: readonly [start: number, end: number] | null,
  ): void {
    const { state } = this;
    const { length } = state.content;
    const [start, end] = selection ?? [length, length];
    const { ref, n } = unusedImageRef(state.content, this.#nextAttachment);
    this.#nextAttachment = n + 1;
    state.attachments.push({ ref, name, bitmap });
    state.content = insertBlock(state.content, start, end, imageMarkdown(name, ref));
  }

  removeAttachment(ref: string): void {
    this.state.attachments = this.state.attachments.filter((a) => a.ref !== ref);
  }
}
