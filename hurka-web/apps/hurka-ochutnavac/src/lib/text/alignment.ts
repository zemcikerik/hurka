export type Alignment = 'left' | 'center' | 'right';

export const ALIGNMENTS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
] as const satisfies readonly { value: Alignment; label: string }[];

export function alignOffset(align: Alignment, available: number, width: number): number {
  const free = available - width;
  switch (align) {
    case 'left':
      return 0;
    case 'center':
      return Math.floor(free / 2);
    case 'right':
      return free;
  }
}
