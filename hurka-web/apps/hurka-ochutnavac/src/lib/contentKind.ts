import { readChoice } from 'hurka-uniforma/lib/prefs/prefs';

const CONTENT_KINDS = ['text', 'image', 'markdown', 'barcode', 'qrcode'] as const;

export type ContentKind = (typeof CONTENT_KINDS)[number];

export const readContentKind = () => readChoice('kind', CONTENT_KINDS, 'text');
