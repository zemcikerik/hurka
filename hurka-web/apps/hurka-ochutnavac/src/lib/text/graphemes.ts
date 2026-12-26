import { isPrintableAscii } from './ascii';

const segmenter =
  'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : undefined;

export function graphemes(text: string): string[] {
  if (isPrintableAscii(text)) {
    return text.split('');
  }
  if (!segmenter) {
    return Array.from(text);
  }
  return Array.from(segmenter.segment(text), (s) => s.segment);
}

export function textWidth(text: string): number {
  return isPrintableAscii(text) ? text.length : graphemes(text).length;
}
