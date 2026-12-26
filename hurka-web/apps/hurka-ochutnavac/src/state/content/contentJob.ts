import type { PreparedPrint } from '../../lib/print/preparedPrint';
import { prepareRaster } from '../../lib/print/preparePrint';
import type { MonoBitmap } from '../../lib/raster/bitmap';
import type { PrintSettings } from '../print/printSettings.svelte';

export abstract class ContentJob {
  abstract readonly bitmap: MonoBitmap | null;
  abstract readonly pending: boolean;
  abstract readonly error: unknown;
  abstract readonly prepared: PreparedPrint | null;

  protected readonly settings: PrintSettings;

  constructor(settings: PrintSettings) {
    this.settings = settings;
  }

  protected rasterPending(rendering: boolean): boolean {
    return !this.error && (rendering || this.bitmap?.width !== this.settings.dots);
  }

  protected prepareRaster(label: string): PreparedPrint | null {
    const { printer, options } = this.settings;
    return prepareRaster(label, this.bitmap, printer, options);
  }
}
