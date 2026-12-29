import { graphemes, textWidth } from '../text/graphemes';
import { hasRightToLeft } from '../text/rightToLeft';
import type { Drawing } from './drawing';

export function receiptFont(size: number): string {
  return `500 ${size}px "IBM Plex Mono", ui-monospace, monospace`;
}

function monoGrid(dotsPerLine: number, columns: number) {
  const cell = dotsPerLine / columns;
  // IBM Plex Mono advances 0.6 em. 12-dot cell gives 20 px type on a 24-dot line
  const fontSize = cell / 0.6;
  const lineHeight = Math.round(fontSize * 1.2);
  return { cell, fontSize, lineHeight };
}

export async function ensureReceiptFont(sample: string): Promise<void> {
  await document.fonts.load(receiptFont(20), sample);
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
      ctx.font = receiptFont(fontSize);
      ctx.direction = 'ltr';
      const first = Math.max(0, Math.floor(top / lineHeight) - 1);
      const end = Math.ceil(bottom / lineHeight) + 1;
      lines.slice(first, end).forEach((line, i) => {
        const y = (first + i) * lineHeight + baseline;
        if (hasRightToLeft(line)) {
          const text = line.trimStart();
          ctx.textAlign = 'left';
          ctx.fillText(text, (line.length - text.length) * cell, y, textWidth(text) * cell);
          return;
        }
        ctx.textAlign = 'center';
        graphemes(line).forEach((g, col) => {
          if (g !== ' ') {
            ctx.fillText(g, col * cell + cell / 2, y);
          }
        });
      });
    },
  };
}
