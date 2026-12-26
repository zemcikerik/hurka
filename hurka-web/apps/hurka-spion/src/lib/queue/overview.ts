import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
import { plural } from 'hurka-uniforma/lib/util/format';

const TROUBLE: readonly Printer['status'][] = ['offline', 'stalled', 'error'];

const listFormat = new Intl.ListFormat('en', { type: 'conjunction' });

interface Overview {
  trouble: boolean;
  headline: string;
  detail: string;
}

export function overviewOf(printers: readonly Printer[]): Overview {
  const troubled = printers.filter((p) => TROUBLE.includes(p.status));
  const paused = printers.filter((p) => p.paused && !troubled.includes(p));
  const problems = [
    ...troubled.map((p) => `${p.id} ${p.status === 'error' ? 'has an error' : `is ${p.status}`}`),
    ...paused.map((p) => `${p.id} is paused`),
  ];
  const queued = printers.reduce((sum, p) => sum + (p.queued ?? 0), 0);
  const busy = printers.filter((p) => (p.queued ?? 0) > 0).length;
  const waiting =
    queued === 0
      ? 'No jobs are waiting.'
      : `${plural(queued, 'job is', 'jobs are')} waiting on ${plural(busy, 'printer', 'printers')}.`;
  const uncounted = printers.some((p) => p.queued === null);
  return {
    trouble: troubled.length > 0,
    headline: problems.length > 0 ? `${listFormat.format(problems)}.` : 'All printers are running.',
    detail: queued === 0 && uncounted ? 'Tlačič is too busy to count the waiting jobs.' : waiting,
  };
}
