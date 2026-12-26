import { transfer, wrap } from 'comlink';
import { MAX_JOB_BYTES } from 'hurka-uniforma/lib/api/limits';
import type { DitherWorker } from '../../workers/dither.worker';
import { NEUTRAL_ADJUSTMENTS } from './adjustments';
import type { MonoBitmap } from './bitmap';
import { paperStrips, type Drawing } from './drawing';
import type { RasterSettings } from './pipeline';

const worker = new Worker(new URL('../../workers/dither.worker.ts', import.meta.url), {
  type: 'module',
  name: 'dither',
});
const { ready, rasterizeStrip } = wrap<DitherWorker>(worker);

const loaded = new Promise<void>((resolve, reject) => {
  worker.addEventListener('error', () =>
    reject(new Error('The image worker could not load. Reload the page.')),
  );
  void ready().then(() => resolve());
});

export async function rasterizeAsync(
  drawing: Drawing,
  settings: RasterSettings,
  signal?: AbortSignal,
): Promise<MonoBitmap> {
  const { width, height } = drawing;
  const bytesPerRow = Math.ceil(width / 8);
  if (bytesPerRow * height > MAX_JOB_BYTES) {
    throw new Error('This is too long for one print job. Shorten it or make it smaller.');
  }

  await loaded;
  const data = new Uint8Array(bytesPerRow * height);
  let written = 0;
  let carry = new Float32Array(0);
  for (const strip of paperStrips(drawing)) {
    const last = strip.top + strip.height === height;
    const request = { ...strip, ...settings, carry, last };
    const result = await rasterizeStrip(transfer(request, [strip.rgba.buffer]));
    signal?.throwIfAborted();
    data.set(result.bitmap.data, written);
    written += result.bitmap.data.length;
    carry = new Float32Array(result.carry);
  }
  return { width, height, bytesPerRow, data };
}

export function thresholdAsync(
  drawing: Drawing,
  level: number,
  signal?: AbortSignal,
): Promise<MonoBitmap> {
  const settings = { adjustments: NEUTRAL_ADJUSTMENTS, algorithm: 'threshold', level } as const;
  return rasterizeAsync(drawing, settings, signal);
}
