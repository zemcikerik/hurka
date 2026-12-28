import { encodeQrCode, type ErrorCorrection } from '../../lib/code/qrCode';
import type { CodeSymbol } from '../../lib/raster/codeDrawing';
import { CodeJob, type CodeState } from './codeJob.svelte';
import { createDraftState } from './draftState.svelte';

interface QrCodeState extends CodeState {
  errorCorrection: ErrorCorrection;
}

const INITIAL_STATE: QrCodeState = {
  content: 'Húrka, zavri klapačku a žer!',
  align: 'center',
  moduleWidth: 8,
  errorCorrection: 'M',
};

export class QrCodeJob extends CodeJob {
  readonly state = createDraftState('qrcode.content', INITIAL_STATE);
  protected readonly label = 'QR code';

  protected encode(): CodeSymbol {
    return { modules: encodeQrCode(this.state.content, this.state.errorCorrection) };
  }
}
