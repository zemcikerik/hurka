import { NEUTRAL_ADJUSTMENTS } from '../raster/adjustments';
import { bitmapToDataUrl } from '../raster/canvas';
import { rasterizeAsync } from '../raster/ditherClient';
import { exactImageDrawing } from '../raster/imageDrawing';

export interface AttachmentSource {
  ref: string;
  name: string;
  bitmap: ImageBitmap;
}

export interface Attachment {
  ref: string;
  url: string;
  width: number;
  height: number;
}

export async function processAttachment(
  source: AttachmentSource,
  dots: number,
  signal: AbortSignal,
): Promise<Attachment> {
  const { ref, bitmap } = source;
  const width = Math.min(dots, bitmap.width);
  const height = Math.max(1, Math.round((bitmap.height * width) / bitmap.width));
  const dithered = await rasterizeAsync(
    exactImageDrawing(bitmap, width, height),
    { adjustments: NEUTRAL_ADJUSTMENTS, algorithm: 'atkinson', level: 128 },
    signal,
  );
  return { ref, url: bitmapToDataUrl(dithered), width, height };
}
