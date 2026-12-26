import { isSeq } from 'yaml';
import { parseYaml, serialize } from '../yaml/yamlDocument';
import { DEFAULT_PRINTER, type PrinterConfig } from './config';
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
  const doc = parseYaml(text);
  const list = doc.get('printers');
  if (isSeq(list)) {
    if (list.items.length === 0) {
      list.flow = false;
    }
    list.add(doc.createNode(printer));
  } else {
    doc.set('printers', doc.createNode([printer]));
  }
  return serialize(doc, text);
}
