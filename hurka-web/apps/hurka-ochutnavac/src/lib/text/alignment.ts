export type Alignment = 'left' | 'center' | 'right';

export const ALIGNMENTS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
] as const satisfies readonly { value: Alignment; label: string }[];
