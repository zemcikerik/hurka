import * as v from 'valibot';

const TERMINAL_STATUSES = ['completed', 'failed', 'cancelled'] as const;
export type TerminalStatus = (typeof TERMINAL_STATUSES)[number];

export const JobSchema = v.object({
  id: v.string(),
  printer: v.string(),
  kind: v.picklist(['text', 'raw', 'feed', 'drawer']),
  status: v.picklist(['queued', 'printing', ...TERMINAL_STATUSES]),
  created_at: v.string(),
  error: v.string(),
  idempotency_key: v.nullable(v.string()),
});

export type Job = v.InferOutput<typeof JobSchema>;
export type JobStatus = Job['status'];
export type JobKind = Job['kind'];

export function isTerminal(status: JobStatus): status is TerminalStatus {
  return TERMINAL_STATUSES.some((terminal) => status === terminal);
}
