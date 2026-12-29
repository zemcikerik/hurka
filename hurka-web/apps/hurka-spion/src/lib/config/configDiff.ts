import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
import { PRINTER_KEYS, type CodePageConfig, type PrinterConfig } from './config';

type PrinterKey = (typeof PRINTER_KEYS)[number];

interface FieldChange {
  field: PrinterKey;
  from: string;
  to: string;
}

type PrinterChange =
  | { kind: 'added'; id: string }
  | { kind: 'removed'; id: string; queued: number | null }
  | { kind: 'changed'; id: string; queued: number | null; fields: FieldChange[] };

const describeCodePages = (pages: readonly CodePageConfig[]) =>
  pages
    .map(({ name, number, description }) =>
      [name, number, description && `“${description}”`].filter((part) => part !== '').join(' '),
    )
    .join(', ') || 'none';

const describe = (printer: PrinterConfig, field: PrinterKey) =>
  field === 'code_pages' ? describeCodePages(printer.code_pages) : String(printer[field]);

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
    const fields = PRINTER_KEYS.map((field) => ({
      field,
      from: describe(printer, field),
      to: describe(planned, field),
    })).filter(({ from, to }) => from !== to);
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
