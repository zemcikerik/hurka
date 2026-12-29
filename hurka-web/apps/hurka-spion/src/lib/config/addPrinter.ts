import { appendItem } from '../yaml/yamlEdit';
import { DEFAULT_PRINTER, printerEntry, type PrinterConfig } from './config';
import type { ConfigForm } from './configFile';
import { usbDevice } from './device';

function firstUnused(
  used: readonly (string | undefined)[],
  name: (n: number) => string,
  first: number,
): string {
  let n = first;
  while (used.includes(name(n))) {
    n++;
  }
  return name(n);
}

export function unusedUsbDevice(existing: ConfigForm['printers']): string {
  const devices = existing.map((p) => p?.device);
  return firstUnused(devices, (n) => usbDevice(`/dev/usb/lp${n}`), 0);
}

export function addPrinter(text: string, existing: ConfigForm['printers']): string {
  const ids = existing.map((p) => p?.id);
  const printer: PrinterConfig = {
    id: firstUnused(ids, (n) => `printer-${n}`, existing.length + 1),
    device: unusedUsbDevice(existing),
    ...DEFAULT_PRINTER,
  };
  return appendItem(text, ['printers'], printerEntry(printer));
}
