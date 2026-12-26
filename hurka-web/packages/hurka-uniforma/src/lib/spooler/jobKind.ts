import type { JobKind } from './job';

const LABELS: Record<JobKind, string> = {
  text: 'Text',
  raw: 'Raw data',
  feed: 'Paper feed',
  drawer: 'Cash drawer',
};

export function jobKindLabel(kind: JobKind): string {
  return LABELS[kind];
}
