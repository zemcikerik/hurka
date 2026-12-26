import { createContext } from './canvas';
import type { RgbaImage } from './grayscale';

export interface Drawing {
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, top: number, bottom: number) => void;
}

interface Strip extends RgbaImage {
  top: number;
}

const STRIP_ROWS = 2048;

export function* paperStrips({ width, height, draw }: Drawing): Generator<Strip> {
  const ctx = createContext(width, Math.min(STRIP_ROWS, height));
  for (let top = 0; top < height; top += STRIP_ROWS) {
    const rows = Math.min(STRIP_ROWS, height - top);
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, rows);
    ctx.translate(0, -top);
    draw(ctx, top, top + rows);
    ctx.restore();
    yield { top, width, height: rows, rgba: ctx.getImageData(0, 0, width, rows).data };
  }
}
