import { graphemes } from '../text/graphemes';
import type { Drawing } from './drawing';

const RECEIPT_MONO = '"IBM Plex Mono", ui-monospace, monospace';

function monoGrid(dotsPerLine: number, columns: number) {
  const cell = dotsPerLine / columns;
  // IBM Plex Mono advances 0.6 em. 12-dot cell gives 20 px type on a 24-dot line
  const fontSize = cell / 0.6;
  const lineHeight = Math.round(fontSize * 1.2);
  return { cell, fontSize, lineHeight };
}

export async function ensureReceiptFont(sample: string): Promise<void> {
  await document.fonts.load(`500 20px ${RECEIPT_MONO}`, sample);
}

export function textDrawing(
  lines: readonly string[],
  { dotsPerLine, columns }: { dotsPerLine: number; columns: number },
): Drawing {
  const { cell, fontSize, lineHeight } = monoGrid(dotsPerLine, columns);
  const baseline = Math.round(lineHeight * 0.78);
  return {
    width: dotsPerLine,
    height: Math.max(1, lines.length * lineHeight),
    draw: (ctx, top, bottom) => {
      ctx.fillStyle = '#000';
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'center';
      ctx.font = `500 ${fontSize}px ${RECEIPT_MONO}`;
      const first = Math.max(0, Math.floor(top / lineHeight) - 1);
      const end = Math.ceil(bottom / lineHeight) + 1;
      lines.slice(first, end).forEach((line, i) => {
        const y = (first + i) * lineHeight + baseline;
        graphemes(line).forEach((g, col) => {
          if (g !== ' ') {
            ctx.fillText(g, col * cell + cell / 2, y);
          }
        });
      });
    },
  };
}
