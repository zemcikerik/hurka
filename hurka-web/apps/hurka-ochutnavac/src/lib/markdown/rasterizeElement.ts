import { toSvg } from 'html-to-image';
import type { Drawing } from '../raster/drawing';
import { appendFontSamples, embeddedFontsReady, SAMPLES_HEIGHT } from './fontSamples';
import { fontEmbedCss } from './receiptFonts';

export async function rasterizeElement(node: HTMLElement, width: number): Promise<Drawing> {
  const fontEmbedCSS = await fontEmbedCss();
  await document.fonts.ready;
  const height = Math.max(
    1,
    Math.ceil(Math.max(node.scrollHeight, node.getBoundingClientRect().height)),
  );
  const imageHeight = height + SAMPLES_HEIGHT;
  const image = new Image(width, imageHeight);
  image.src = await toSvg(node, {
    width,
    height: imageHeight,
    backgroundColor: '#ffffff',
    fontEmbedCSS,
    style: { transform: 'none', margin: '0', zoom: '1' },
    onClone: ({ root }) => appendFontSamples(root, height),
  });
  await image.decode();
  await embeddedFontsReady(image, height);
  return { width, height, draw: (ctx) => ctx.drawImage(image, 0, 0) };
}
