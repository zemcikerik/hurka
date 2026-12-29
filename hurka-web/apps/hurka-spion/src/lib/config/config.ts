import { ASCII_CODE_PAGE, type CodePage } from 'hurka-uniforma/lib/spooler/codePages';
import { DEFAULT_PAPER } from 'hurka-uniforma/lib/spooler/paper';
import type { Printer } from 'hurka-uniforma/lib/spooler/printer';

const REQUIRED_FIELDS = [
  'id',
  'device',
  'characters_per_line',
  'dots_per_line',
  'feed_lines',
  'initialize',
  'cash_drawer',
] as const satisfies readonly (keyof Printer)[];

export const PRINTER_FIELDS = [...REQUIRED_FIELDS, 'cancel_kanji', 'code_page'] as const;
export const PRINTER_KEYS = [...PRINTER_FIELDS, 'code_pages'] as const;

export type PrinterField = (typeof PRINTER_FIELDS)[number];
export const CODE_PAGE_FIELDS = ['name', 'number', 'description'] as const;
export type CodePageField = (typeof CODE_PAGE_FIELDS)[number];
export type CodePageConfig = Pick<CodePage, CodePageField>;
export interface PrinterConfig extends Pick<Printer, PrinterField> {
  code_pages: CodePageConfig[];
}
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
  number: { min: 0, max: 255 },
} as const;

export const MAX_PRINTERS = 32;
export const MAX_CODE_PAGES = 32;
export const MAX_DESCRIPTION_BYTES = 200;

export const DEFAULT_LISTEN = '127.0.0.1';

export const DEFAULT_PORT = 8080;

export const DEFAULT_PRINTER = {
  ...DEFAULT_PAPER,
  initialize: true,
  cash_drawer: false,
  cancel_kanji: false,
  code_page: ASCII_CODE_PAGE,
  code_pages: [],
} satisfies Partial<PrinterConfig>;

export function printerEntry(printer: PrinterConfig): Record<string, unknown> {
  const { cancel_kanji, code_page, code_pages } = printer;
  return {
    ...Object.fromEntries(REQUIRED_FIELDS.map((key) => [key, printer[key]])),
    ...(cancel_kanji && { cancel_kanji }),
    ...((code_pages.length > 0 || code_page !== ASCII_CODE_PAGE) && {
      code_page,
      code_pages: code_pages.map(({ name, number, description }) => ({
        name,
        number,
        ...(description && { description }),
      })),
    }),
  };
}
