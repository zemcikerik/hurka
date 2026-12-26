import { expose, transfer } from 'comlink';
import { rasterizeStrip, type StripRequest } from '../lib/raster/pipeline';

const ditherWorker = {
  ready: () => true,
  rasterizeStrip(request: StripRequest) {
    const result = rasterizeStrip(request);
    return transfer(result, [result.bitmap.data.buffer, result.carry.buffer]);
  },
};

export type DitherWorker = typeof ditherWorker;

expose(ditherWorker);
