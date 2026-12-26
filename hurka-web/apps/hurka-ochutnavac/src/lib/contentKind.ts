import { readChoice } from 'hurka-uniforma/lib/prefs/prefs';

const CONTENT_KINDS = ['text', 'image', 'markdown'] as const;

export type ContentKind = (typeof CONTENT_KINDS)[number];

export const readContentKind = () => readChoice('kind', CONTENT_KINDS, 'text');
