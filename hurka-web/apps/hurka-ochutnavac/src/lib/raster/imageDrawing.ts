import type { Alignment } from '../text/alignment';
import type { Drawing } from './drawing';

export type Rotation = 0 | 90 | 180 | 270;

export interface ImageLayout {
  dotsPerLine: number;
  width: number;
  align: Alignment;
  rotation: Rotation;
  maxHeight: number | null;
}

function isSideways(rotation: Rotation): boolean {
  return rotation === 90 || rotation === 270;
}

export function scaledSize(
  sourceWidth: number,
  sourceHeight: number,
  layout: Pick<ImageLayout, 'dotsPerLine' | 'width' | 'rotation' | 'maxHeight'>,
): { width: number; height: number } {
  const [w0, h0] = isSideways(layout.rotation)
    ? [sourceHeight, sourceWidth]
    : [sourceWidth, sourceHeight];
  let width = Math.max(1, Math.min(layout.dotsPerLine, Math.round(layout.width)));
  let height = Math.max(1, Math.round((h0 * width) / w0));
  if (layout.maxHeight !== null && height > layout.maxHeight) {
    height = layout.maxHeight;
    width = Math.max(1, Math.round((w0 * height) / h0));
  }
  return { width, height };
}

function alignOffset(align: Alignment, paperWidth: number, width: number): number {
  const free = paperWidth - width;
  switch (align) {
    case 'left':
      return 0;
    case 'center':
      return Math.floor(free / 2);
    case 'right':
      return free;
  }
}

export function imageDrawing(
  source: CanvasImageSource & { width: number; height: number },
  layout: ImageLayout,
): Drawing {
  const { width, height } = scaledSize(source.width, source.height, layout);
  const x = alignOffset(layout.align, layout.dotsPerLine, width);
  const [drawWidth, drawHeight] = isSideways(layout.rotation) ? [height, width] : [width, height];
  return {
    width: layout.dotsPerLine,
    height,
    draw: (ctx) => {
      ctx.imageSmoothingQuality = 'high';
      ctx.translate(x + width / 2, height / 2);
      ctx.rotate((layout.rotation * Math.PI) / 180);
      ctx.drawImage(source, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
    },
  };
}

export function exactImageDrawing(
  source: CanvasImageSource,
  width: number,
  height: number,
): Drawing {
  return {
    width,
    height,
    draw: (ctx) => {
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source, 0, 0, width, height);
    },
  };
}
