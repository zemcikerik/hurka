import type { Printer, PrinterStatus } from './printer';

export interface StatusLabel {
  label: string;
  tone: 'success' | 'warning' | 'danger' | 'secondary';
}

const STATUSES: Record<PrinterStatus, StatusLabel> = {
  checking: { label: 'Checking', tone: 'warning' },
  ready: { label: 'Ready', tone: 'success' },
  printing: { label: 'Printing', tone: 'warning' },
  stalled: { label: 'Stalled', tone: 'danger' },
  offline: { label: 'Offline', tone: 'danger' },
  error: { label: 'Error', tone: 'danger' },
};

export function printerStatusLabel({
  status,
  paused,
}: Pick<Printer, 'status' | 'paused'>): StatusLabel {
  if (!paused) {
    return STATUSES[status];
  }
  if (status === 'ready') {
    return { label: 'Paused', tone: 'warning' };
  }
  if (status === 'printing') {
    return { label: 'Pausing after this job', tone: 'warning' };
  }
  const { label, tone } = STATUSES[status];
  return { label: `${label}, paused`, tone };
}
