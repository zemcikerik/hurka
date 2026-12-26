import { isPrintableAscii } from './ascii';
import { normalizeNewlines } from './newlines';

interface Replacement {
  from: string;
  to: string;
  count: number;
}

interface TransliterationResult {
  text: string;
  replacements: Replacement[];
}

const SYMBOLS: Record<string, string> = {
  '–': '-', // en dash
  '—': '-', // em dash
  '‒': '-',
  '−': '-', // minus sign
  '‐': '-',
  '‑': '-',
  '‘': "'",
  '’': "'",
  '‚': "'",
  '‛': "'",
  '′': "'",
  '“': '"',
  '”': '"',
  '„': '"',
  '‟': '"',
  '″': '"',
  '«': '<<',
  '»': '>>',
  '‹': '<',
  '›': '>',
  '…': '...',
  '•': '*',
  '·': '.',
  '€': 'EUR',
  '£': 'GBP',
  '¥': 'JPY',
  '¢': 'c',
  '×': 'x',
  '÷': '/',
  '°': 'deg',
  '±': '+/-',
  '≤': '<=',
  '≥': '>=',
  '≠': '!=',
  '≈': '~',
  '→': '->',
  '←': '<-',
  '↔': '<->',
  '⇒': '=>',
  '¼': '1/4',
  '½': '1/2',
  '¾': '3/4',
  '¹': '1',
  '²': '2',
  '³': '3',
  '©': '(C)',
  '®': '(R)',
  '™': 'TM',
  '§': 'S',
  '¶': 'P',
  '№': 'No.',
  ß: 'ss',
  ẞ: 'SS',
  Æ: 'AE',
  æ: 'ae',
  Œ: 'OE',
  œ: 'oe',
  Ø: 'O',
  ø: 'o',
  Ł: 'L',
  ł: 'l',
  Đ: 'D',
  đ: 'd',
  Ð: 'D',
  ð: 'd',
  Þ: 'Th',
  þ: 'th',
  ı: 'i',
  '¡': '!',
  '¿': '?',
};

const REMOVED = /[\u00AD\u200B-\u200D\u2060\uFEFF]/u;
const COMBINING_MARKS = /\p{M}/gu;

function transliterateChar(ch: string): string {
  if (ch === '\n' || ch === '\t' || isPrintableAscii(ch)) {
    return ch;
  }
  const symbol = SYMBOLS[ch];
  if (symbol !== undefined) {
    return symbol;
  }
  if (REMOVED.test(ch)) {
    return '';
  }
  const stripped = ch.normalize('NFD').replace(COMBINING_MARKS, '');
  if (stripped === '' && /\p{M}/u.test(ch)) {
    return '';
  }
  if (stripped !== '' && isPrintableAscii(stripped)) {
    return stripped;
  }
  const compat = ch.normalize('NFKD').replace(COMBINING_MARKS, '');
  if (compat !== '' && isPrintableAscii(compat)) {
    return compat;
  }
  if (/\s/u.test(ch)) {
    return ' ';
  }
  return '?';
}

export function transliterate(input: string): TransliterationResult {
  const text = normalizeNewlines(input);
  const counts = new Map<string, Replacement>();
  let out = '';
  for (const ch of text) {
    const mapped = transliterateChar(ch);
    if (mapped !== ch) {
      const entry = counts.get(ch);
      if (entry) {
        entry.count += 1;
      } else {
        counts.set(ch, { from: ch, to: mapped, count: 1 });
      }
    }
    out += mapped;
  }
  return { text: out, replacements: [...counts.values()] };
}
