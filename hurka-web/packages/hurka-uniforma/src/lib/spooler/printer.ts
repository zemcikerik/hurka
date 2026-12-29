import * as v from 'valibot';
import { ASCII_CODE_PAGE, CodePageSchema } from './codePages';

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
  cancel_kanji: v.optional(v.boolean(), false),
  code_page: v.optional(v.string(), ASCII_CODE_PAGE),
  code_pages: v.optional(v.array(CodePageSchema), []),
});

export type Printer = v.InferOutput<typeof PrinterSchema>;
export type PrinterStatus = Printer['status'];
