import { alignOffset, type Alignment } from '../text/alignment';
import type { Drawing } from './drawing';
import { receiptFont } from './textDrawing';

export interface CodeSymbol {
  modules: readonly (readonly boolean[])[];
  rowHeight?: number;
  text?: string;
}

interface CodeLayout {
  dotsPerLine: number;
  align: Alignment;
  moduleWidth: number;
}

const TEXT_FONT_SIZE = 20;
const TEXT_HEIGHT = 26;

export function maxModuleWidth({ modules }: CodeSymbol, dotsPerLine: number): number {
  return Math.floor(dotsPerLine / (modules[0]?.length ?? 1));
}

export function codeDrawing(
  { modules, rowHeight, text }: CodeSymbol,
  { dotsPerLine, align, moduleWidth }: CodeLayout,
): Drawing {
  const width = (modules[0]?.length ?? 0) * moduleWidth;
  const height = rowHeight ?? moduleWidth;
  const x = alignOffset(align, dotsPerLine, width);
  const textTop = modules.length * height;

  return {
    width: dotsPerLine,
    height: textTop + (text ? TEXT_HEIGHT : 0),
    draw: (ctx) => {
      ctx.fillStyle = '#000';
      modules.forEach((row, y) => {
        row.forEach((dark, column) => {
          if (dark) {
            ctx.fillRect(x + column * moduleWidth, y * height, moduleWidth, height);
          }
        });
      });

      if (text) {
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'center';
        ctx.font = receiptFont(TEXT_FONT_SIZE);
        ctx.fillText(text, x + width / 2, textTop + TEXT_FONT_SIZE, width);
      }
    },
  };
}
