import type { CharacterSet } from './characterSet';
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

function transliterateChar(ch: string, supported: CharacterSet): string {
  if (ch === '\n' || ch === '\t') {
    return ch;
  }
  if (REMOVED.test(ch)) {
    return '';
  }
  if (supported.has(ch)) {
    return ch;
  }
  const symbol = SYMBOLS[ch];
  if (symbol !== undefined) {
    return symbol;
  }
  const printable = (text: string) => text !== '' && Array.from(text).every(supported.has);
  const stripped = ch.normalize('NFD').replace(COMBINING_MARKS, '');
  if (stripped === '' && /\p{M}/u.test(ch)) {
    return '';
  }
  if (printable(stripped)) {
    return stripped;
  }
  const compat = ch.normalize('NFKD').replace(COMBINING_MARKS, '');
  if (printable(compat)) {
    return compat;
  }
  if (/\s/u.test(ch)) {
    return ' ';
  }
  return '?';
}

export function transliterate(input: string, supported: CharacterSet): TransliterationResult {
  const text = normalizeNewlines(input).normalize('NFC');
  const counts = new Map<string, Replacement>();
  let out = '';
  for (const ch of text) {
    const mapped = transliterateChar(ch, supported);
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
