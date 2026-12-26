import type { Printer } from './printer';

export const PAPER_SIZES = {
  '58': { characters_per_line: 32, dots_per_line: 384 },
  '80': { characters_per_line: 48, dots_per_line: 576 },
} as const;

export const DEFAULT_PAPER = {
  ...PAPER_SIZES['58'],
  feed_lines: 3,
} satisfies Pick<Printer, 'characters_per_line' | 'dots_per_line' | 'feed_lines'>;
