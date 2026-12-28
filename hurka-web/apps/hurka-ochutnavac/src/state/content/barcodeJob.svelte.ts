import { encodeBarcode, type BarcodeFormat } from '../../lib/code/barcode';
import type { CodeSymbol } from '../../lib/raster/codeDrawing';
import { CodeJob, type CodeState } from './codeJob.svelte';
import { createDraftState } from './draftState.svelte';

interface BarcodeState extends CodeState {
  format: BarcodeFormat;
  height: number;
  showText: boolean;
}

const INITIAL_STATE: BarcodeState = {
  content: 'KLOBASA-2026',
  align: 'center',
  moduleWidth: 3,
  format: 'CODE128',
  height: 80,
  showText: true,
};

export class BarcodeJob extends CodeJob {
  readonly state = createDraftState('barcode.content', INITIAL_STATE);
  protected readonly label = 'Barcode';

  protected encode(): CodeSymbol {
    const { content, format, height, showText } = this.state;
    const { modules, text } = encodeBarcode(content, format);
    return { modules: [modules], rowHeight: height, text: showText ? text : undefined };
  }
}
