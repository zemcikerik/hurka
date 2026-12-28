import { DOTS_PER_MM } from 'hurka-uniforma/lib/spooler/resolution';
import { plural } from 'hurka-uniforma/lib/util/format';

export const TEXT_LINE_DOTS = 30;

export function rasterLengthMm(rows: number): number {
  return rows / DOTS_PER_MM;
}

export function textLengthMm(lines: number): number {
  return (lines * TEXT_LINE_DOTS) / DOTS_PER_MM;
}

export function formatDots(dots: number, mmDigits = 0): string {
  return `${plural(dots, 'dot', 'dots')} (${(dots / DOTS_PER_MM).toFixed(mmDigits)} mm)`;
}
