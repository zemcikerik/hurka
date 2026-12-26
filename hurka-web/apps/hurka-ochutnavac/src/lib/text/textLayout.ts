import type { Alignment } from './alignment';
import { graphemes, textWidth } from './graphemes';
import { normalizeNewlines } from './newlines';

const TAB_SIZE = 4;

export function expandTabs(line: string): string {
  if (!line.includes('\t')) {
    return line;
  }
  let out = '';
  let column = 0;
  for (const g of graphemes(line)) {
    if (g === '\t') {
      const spaces = TAB_SIZE - (column % TAB_SIZE);
      out += ' '.repeat(spaces);
      column += spaces;
    } else {
      out += g;
      column += 1;
    }
  }
  return out;
}

function hardWrap(word: string, columns: number): string[] {
  const chars = graphemes(word);
  const pieces: string[] = [];
  for (let i = 0; i < chars.length; i += columns) {
    pieces.push(chars.slice(i, i + columns).join(''));
  }
  return pieces;
}

function wrapLine(line: string, columns: number): string[] {
  const out: string[] = [];
  let current = '';
  let currentWidth = 0;
  let pending = '';
  const tokens = line.match(/ +|[^ ]+/g) ?? [];
  for (const token of tokens) {
    if (token.startsWith(' ')) {
      if (currentWidth === 0 && out.length > 0) {
        continue;
      }
      pending = currentWidth === 0 ? token.slice(0, Math.max(0, columns - 1)) : token;
      continue;
    }
    const tokenWidth = textWidth(token);
    if (currentWidth + pending.length + tokenWidth <= columns) {
      current += pending + token;
      currentWidth += pending.length + tokenWidth;
    } else {
      if (currentWidth > 0) {
        out.push(current);
      }
      const pieces = hardWrap(token, columns);
      current = pieces.pop() ?? '';
      currentWidth = textWidth(current);
      for (const piece of pieces) {
        out.push(piece);
      }
    }
    pending = '';
  }
  if (currentWidth > 0 || out.length === 0) {
    out.push(current);
  }
  return out;
}

export function wrapText(text: string, columns: number): string[] {
  const cols = Math.max(1, Math.floor(columns));
  return normalizeNewlines(text)
    .split('\n')
    .flatMap((line) => wrapLine(expandTabs(line), cols))
    .map((line) => line.trimEnd());
}

export function alignLines(lines: string[], columns: number, alignment: Alignment): string[] {
  if (alignment === 'left') {
    return lines.map((l) => l.trimEnd());
  }
  return lines.map((raw) => {
    const line = raw.trim();
    const free = Math.max(0, columns - textWidth(line));
    if (line === '') {
      return '';
    }
    const pad = alignment === 'center' ? Math.floor(free / 2) : free;
    return ' '.repeat(pad) + line;
  });
}

export function layoutText(text: string, columns: number, alignment: Alignment): string[] {
  return alignLines(wrapText(text, columns), columns, alignment);
}
