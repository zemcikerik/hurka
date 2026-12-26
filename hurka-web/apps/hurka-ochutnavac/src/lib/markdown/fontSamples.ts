import { createContext } from '../raster/canvas';
import { FACES, type Face } from './receiptFonts';

const SAMPLE_PX = 16;
export const SAMPLES_HEIGHT = FACES.length * SAMPLE_PX;
const FONT_TIMEOUT_MS = 5000;
const FONT_POLL_MS = 10;

export function appendFontSamples(root: Element, top: number): void {
  FACES.forEach(({ family, style, weight, subset }, i) => {
    const sample = document.createElement('div');
    sample.textContent = subset.sample;
    sample.style.cssText = `all:initial;position:absolute;left:0;top:${top + i * SAMPLE_PX}px;width:${SAMPLE_PX}px;height:${SAMPLE_PX}px;overflow:hidden;color:#000;font:${style} ${weight.split(' ').at(-1)} ${SAMPLE_PX}px/1 '${family}'`;
    root.append(sample);
  });
}

export async function embeddedFontsReady(image: HTMLImageElement, top: number): Promise<void> {
  const ctx = createContext(SAMPLE_PX, SAMPLES_HEIGHT);
  const isDrawn = (_: Face, i: number) => {
    const { data } = ctx.getImageData(0, i * SAMPLE_PX, SAMPLE_PX, SAMPLE_PX);
    return data.some((value, at) => at % 4 === 0 && value < 128);
  };
  const deadline = performance.now() + FONT_TIMEOUT_MS;
  for (;;) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, SAMPLE_PX, SAMPLES_HEIGHT);
    ctx.drawImage(image, 0, -top);
    if (FACES.every(isDrawn)) {
      return;
    }
    if (performance.now() > deadline) {
      throw new Error('The receipt fonts did not load. Reload the page.');
    }
    await new Promise((resolve) => setTimeout(resolve, FONT_POLL_MS));
  }
}
