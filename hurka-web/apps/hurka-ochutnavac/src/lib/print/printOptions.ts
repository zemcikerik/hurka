import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
import { DEFAULT_BAND_HEIGHT, type RasterOptions } from './escpos';

export interface PrintOptions {
  extraFeed: number;
  cut: boolean;
  initialize: 'printer' | 'yes' | 'no';
  bandHeight: number;
}

export const DEFAULT_PRINT_OPTIONS: PrintOptions = {
  extraFeed: 0,
  cut: false,
  initialize: 'printer',
  bandHeight: DEFAULT_BAND_HEIGHT,
};

export function encodingOptions(options: PrintOptions, printer: Printer): Required<RasterOptions> {
  return {
    initialize:
      options.initialize === 'printer' ? printer.initialize : options.initialize === 'yes',
    feed: printer.feed_lines + options.extraFeed,
    cut: options.cut,
    bandHeight: options.bandHeight,
  };
}
