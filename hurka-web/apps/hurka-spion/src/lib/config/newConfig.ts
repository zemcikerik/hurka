import { stringify } from 'yaml';
import { DEFAULT_PORT, DEFAULT_PRINTER, PRINTER_FIELDS, type PrinterConfig } from './config';
import { SIMULATED_DEVICE } from './device';

export function newConfig(printers: readonly PrinterConfig[]): string {
  const entries = printers.map((printer) =>
    Object.fromEntries(PRINTER_FIELDS.map((key) => [key, printer[key]])),
  );
  return `# Tlačič does not report its port: this is the default.
port: ${DEFAULT_PORT}
${stringify({ printers: entries }, { lineWidth: 0 })}`;
}

export const EXAMPLE_CONFIG = newConfig([
  { id: 'counter', device: SIMULATED_DEVICE, ...DEFAULT_PRINTER },
]);
