import { isTerminal, type Job } from 'hurka-uniforma/lib/spooler/job';
import type { Printer } from 'hurka-uniforma/lib/spooler/printer';

export interface PrinterQueue {
  printing: Job | null;
  waiting: Job[];
  finished: Job[];
}

export function queueOf(printer: Printer, jobs: readonly Job[]): PrinterQueue {
  const own = jobs.filter((job) => job.printer === printer.id);
  return {
    printing: own.find((job) => job.status === 'printing') ?? null,
    waiting: own.filter((job) => job.status === 'queued').reverse(),
    finished: own.filter((job) => isTerminal(job.status)),
  };
}
