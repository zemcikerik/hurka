import { DEFAULT_PAPER } from 'hurka-uniforma/lib/spooler/paper';
import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
import { DEFAULT_PRINT_OPTIONS } from '../../lib/print/printOptions';

export class PrintSettings {
  readonly printer: Printer | null;
  options = $state(DEFAULT_PRINT_OPTIONS);

  readonly #paper = $derived.by(() => this.printer ?? DEFAULT_PAPER);
  readonly dots = $derived(this.#paper.dots_per_line);
  readonly columns = $derived(this.#paper.characters_per_line);
  readonly feedLines = $derived(this.#paper.feed_lines + this.options.extraFeed);

  constructor(getPrinter: () => Printer | null) {
    this.printer = $derived.by(getPrinter);
  }
}
