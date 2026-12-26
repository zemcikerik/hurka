import * as v from 'valibot';

const Positive = v.pipe(v.number(), v.gtValue(0));

export const PrinterSchema = v.object({
  id: v.string(),
  device: v.string(),
  status: v.picklist(['checking', 'ready', 'printing', 'stalled', 'offline', 'error']),
  error: v.string(),
  paused: v.boolean(),
  queued: v.nullable(v.number()),
  feed_lines: v.number(),
  initialize: v.boolean(),
  characters_per_line: Positive,
  dots_per_line: Positive,
  cash_drawer: v.boolean(),
});

export type Printer = v.InferOutput<typeof PrinterSchema>;
export type PrinterStatus = Printer['status'];
