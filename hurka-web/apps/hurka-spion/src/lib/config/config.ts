import { DEFAULT_PAPER } from 'hurka-uniforma/lib/spooler/paper';
import type { Printer } from 'hurka-uniforma/lib/spooler/printer';

export const PRINTER_FIELDS = [
  'id',
  'device',
  'characters_per_line',
  'dots_per_line',
  'feed_lines',
  'initialize',
  'cash_drawer',
] as const satisfies readonly (keyof Printer)[];

export type PrinterField = (typeof PRINTER_FIELDS)[number];
export type PrinterConfig = Pick<Printer, PrinterField>;
export const USER_FIELDS = ['name', 'password_bcrypt'] as const;
export type UserField = (typeof USER_FIELDS)[number];
export type UserConfig = Record<UserField, string>;
export type ValueList = 'allowed_hosts' | 'allowed_origins' | 'tokens_sha256';
export type AccessList = 'users' | ValueList;

export interface Config extends Record<ValueList, string[]> {
  listen: string;
  port: number;
  printers: PrinterConfig[];
  users: UserConfig[];
}

export const LIMITS = {
  port: { min: 1, max: 65535 },
  characters_per_line: { min: 1, max: 255 },
  dots_per_line: { min: 1, max: 2048 },
  feed_lines: { min: 0, max: 10 },
} as const;

export const MAX_PRINTERS = 32;

export const DEFAULT_LISTEN = '127.0.0.1';

export const DEFAULT_PORT = 8080;

export const DEFAULT_PRINTER = {
  ...DEFAULT_PAPER,
  initialize: false,
  cash_drawer: false,
} as const satisfies Partial<PrinterConfig>;
