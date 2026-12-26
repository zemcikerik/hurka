import { bitmapToRgba, type MonoBitmap } from './bitmap';

function readableContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas 2D is not available in this browser.');
  }
  return ctx;
}

export function createContext(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return readableContext(canvas);
}

export function bitmapToDataUrl(bitmap: MonoBitmap): string {
  const ctx = createContext(bitmap.width, bitmap.height);
  ctx.putImageData(new ImageData(bitmapToRgba(bitmap), bitmap.width, bitmap.height), 0, 0);
  const url = ctx.canvas.toDataURL('image/png');
  if (url === 'data:,') {
    throw new Error('The image is too tall for Markdown. Print it on its own.');
  }
  return url;
}
