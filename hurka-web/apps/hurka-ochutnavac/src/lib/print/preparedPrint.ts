import type { TextContent } from 'hurka-uniforma/lib/api/api';
import { MAX_JOB_BYTES } from 'hurka-uniforma/lib/api/limits';
import { formatBytes } from 'hurka-uniforma/lib/util/format';

interface PreparedSummary {
  label: string;
  printerId: string;
  bytes: number;
  lengthMm: number;
  warnings: string[];
}

export type PreparedPrint = PreparedSummary &
  ({ kind: 'text'; content: TextContent } | { kind: 'raw'; data: Uint8Array<ArrayBuffer> });

export const LONG_RECEIPT_MM = 500;

export function isTooLarge({ bytes }: Pick<PreparedSummary, 'bytes'>): boolean {
  return bytes > MAX_JOB_BYTES;
}

export function sizeWarnings(lengthMm: number, bytes: number): string[] {
  const warnings: string[] = [];
  if (lengthMm > LONG_RECEIPT_MM) {
    warnings.push(
      `This receipt is about ${Math.round(lengthMm / 10)} cm long. Check there is enough paper.`,
    );
  }
  if (isTooLarge({ bytes })) {
    warnings.push(`It is over Tlačič’s limit of ${formatBytes(MAX_JOB_BYTES)}. Shorten it.`);
  }
  return warnings;
}
