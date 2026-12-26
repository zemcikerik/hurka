import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
import { PRINTER_FIELDS, type PrinterConfig, type PrinterField } from './config';

interface FieldChange {
  field: PrinterField;
  from: string;
  to: string;
}

type PrinterChange =
  | { kind: 'added'; id: string }
  | { kind: 'removed'; id: string; queued: number | null }
  | { kind: 'changed'; id: string; queued: number | null; fields: FieldChange[] };

export function diffPrinters(
  running: readonly Printer[],
  next: readonly PrinterConfig[],
): PrinterChange[] {
  const changes: PrinterChange[] = [];
  for (const printer of running) {
    const { id, queued } = printer;
    const planned = next.find((p) => p.id === id);
    if (!planned) {
      changes.push({ kind: 'removed', id, queued });
      continue;
    }
    const fields = PRINTER_FIELDS.filter((field) => printer[field] !== planned[field]).map(
      (field) => ({ field, from: String(printer[field]), to: String(planned[field]) }),
    );
    if (fields.length > 0) {
      changes.push({ kind: 'changed', id, queued, fields });
    }
  }
  for (const { id } of next) {
    if (!running.some((p) => p.id === id)) {
      changes.push({ kind: 'added', id });
    }
  }
  return changes;
}
