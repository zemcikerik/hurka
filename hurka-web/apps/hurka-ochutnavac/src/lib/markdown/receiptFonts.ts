import archivoItalicLatinExt from '@fontsource-variable/archivo/files/archivo-latin-ext-wdth-italic.woff2?url';
import archivoLatinExt from '@fontsource-variable/archivo/files/archivo-latin-ext-wdth-normal.woff2?url';
import archivoItalicLatin from '@fontsource-variable/archivo/files/archivo-latin-wdth-italic.woff2?url';
import archivoLatin from '@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2?url';
import plex500Latin from '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2?url';
import plex700Latin from '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-700-normal.woff2?url';
import plex500LatinExt from '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-ext-500-normal.woff2?url';
import plex700LatinExt from '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-ext-700-normal.woff2?url';
import { base64Bytes } from 'hurka-uniforma/lib/util/base64';

const LATIN = {
  sample: 'H',
  range:
    'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
};

const LATIN_EXT = {
  sample: 'Č',
  range:
    'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF',
};

export interface Face {
  family: string;
  style: 'normal' | 'italic';
  weight: string;
  stretch?: string;
  url: string;
  subset: typeof LATIN;
}

const ARCHIVO = { family: 'Archivo Variable', weight: '100 900', stretch: '62% 125%' };
const PLEX = { family: 'IBM Plex Mono', style: 'normal' } as const;

export const FACES: Face[] = [
  { ...ARCHIVO, style: 'normal', url: archivoLatin, subset: LATIN },
  { ...ARCHIVO, style: 'normal', url: archivoLatinExt, subset: LATIN_EXT },
  { ...ARCHIVO, style: 'italic', url: archivoItalicLatin, subset: LATIN },
  { ...ARCHIVO, style: 'italic', url: archivoItalicLatinExt, subset: LATIN_EXT },
  { ...PLEX, weight: '500', url: plex500Latin, subset: LATIN },
  { ...PLEX, weight: '500', url: plex500LatinExt, subset: LATIN_EXT },
  { ...PLEX, weight: '700', url: plex700Latin, subset: LATIN },
  { ...PLEX, weight: '700', url: plex700LatinExt, subset: LATIN_EXT },
];

async function inlineFace({ family, style, weight, stretch, url, subset }: Face): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Font ${url} failed to load (${response.status}).`);
  }
  const base64 = base64Bytes(new Uint8Array(await response.arrayBuffer()));
  const src = `url(data:font/woff2;base64,${base64}) format('woff2')`;
  return `@font-face{font-family:'${family}';font-style:${style};font-weight:${weight};font-stretch:${stretch ?? 'normal'};font-display:block;src:${src};unicode-range:${subset.range};}`;
}

let fontCss: Promise<string> | null = null;

export function fontEmbedCss(): Promise<string> {
  fontCss ??= Promise.all(FACES.map(inlineFace))
    .then((rules) => rules.join('\n'))
    .catch((err: unknown) => {
      fontCss = null;
      throw err;
    });
  return fontCss;
}
