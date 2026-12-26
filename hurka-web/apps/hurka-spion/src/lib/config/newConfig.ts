import { stringify } from 'yaml';
import {
  DEFAULT_LISTEN,
  DEFAULT_PORT,
  DEFAULT_PRINTER,
  PRINTER_FIELDS,
  type PrinterConfig,
} from './config';
import { SIMULATED_DEVICE } from './device';

export function newConfig(printers: readonly PrinterConfig[]): string {
  const entries = printers.map((printer) =>
    Object.fromEntries(PRINTER_FIELDS.map((key) => [key, printer[key]])),
  );
  return `# Tlačič reports only its printers. Before using this file, check the address and port,
# and add your logins, allowed hosts and allowed origins again.
listen: ${DEFAULT_LISTEN} # must be 0.0.0.0 in Docker
port: ${DEFAULT_PORT}
${stringify({ printers: entries }, { lineWidth: 0 })}`;
}

export const EXAMPLE_CONFIG = newConfig([
  { id: 'counter', device: SIMULATED_DEVICE, ...DEFAULT_PRINTER },
]);
