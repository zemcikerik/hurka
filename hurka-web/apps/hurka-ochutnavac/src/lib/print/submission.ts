import { isTerminal, type Job, type TerminalStatus } from 'hurka-uniforma/lib/spooler/job';

export type Outcome = TerminalStatus | 'error' | 'unconfirmed';

export type Progress =
  | { phase: 'sending' }
  | { phase: 'tracking'; job: Job }
  | { phase: 'finished'; outcome: Outcome }
  | { phase: 'lost' };

export type Submission = Progress & { key: number; label: string; printer: string };

export function progressOf(
  job: Job,
): { phase: 'tracking'; job: Job } | { phase: 'finished'; outcome: TerminalStatus } {
  return isTerminal(job.status)
    ? { phase: 'finished', outcome: job.status }
    : { phase: 'tracking', job };
}

export function isSameJob(a: Job, b: Job): boolean {
  return a.id === b.id && a.idempotency_key === b.idempotency_key;
}

function describeOutcome(outcome: Outcome, printer: string): string {
  switch (outcome) {
    case 'completed':
      return `Printed on ${printer}.`;
    case 'failed':
      return `Failed on ${printer}.`;
    case 'cancelled':
      return 'Cancelled.';
    case 'error':
      return 'Not sent.';
    case 'unconfirmed':
      return 'Not confirmed. It will not print twice if you print it again unchanged.';
  }
}

export function describeSubmission(submission: Submission, paused = false): string {
  const { printer } = submission;
  switch (submission.phase) {
    case 'sending':
      return 'Sending…';
    case 'tracking':
      if (submission.job.status === 'printing') {
        return 'Printing…';
      }
      return paused
        ? `Queued. It prints once ${printer} is resumed.`
        : 'Queued, waiting for the printer…';
    case 'finished':
      return describeOutcome(submission.outcome, printer);
    case 'lost':
      return 'Stopped tracking this job.';
  }
}
