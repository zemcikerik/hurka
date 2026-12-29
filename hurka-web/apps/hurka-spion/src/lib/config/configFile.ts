import { isAlias, isMap, isScalar, isSeq, type YAMLMap } from 'yaml';
import { ASCII_CODE_PAGE } from 'hurka-uniforma/lib/spooler/codePages';
import type { Path, Problem } from '../yaml/problem';
import { YamlReader } from '../yaml/yamlReader';
import { isNull, isUnset, parseBoolean, parseInteger, scalarText } from '../yaml/yamlScalar';
import { isIpAddress, PASSWORD_HASH, USER_NAME, VALUE_FORMATS } from './accessFormat';
import { codePageNameWarning } from './codePageNames';
import {
  CODE_PAGE_FIELDS,
  LIMITS,
  MAX_CODE_PAGES,
  MAX_DESCRIPTION_BYTES,
  MAX_PRINTERS,
  PRINTER_FIELDS,
  PRINTER_KEYS,
  USER_FIELDS,
  type AccessList,
  type CodePageConfig,
  type CodePageField,
  type Config,
  type PrinterConfig,
  type PrinterField,
  type UserConfig,
  type UserField,
  type ValueList,
} from './config';
import { isDevice, SIMULATED_DEVICE } from './device';

type ListForm<T> = T[] | null;

export interface PrinterForm extends Record<PrinterField, string> {
  code_pages: ListForm<Record<CodePageField, string> | null>;
  code_page_choices: { name: string; description: string }[];
}

export interface ConfigForm extends Record<ValueList, ListForm<string>> {
  listen: string;
  port: string;
  printers: (PrinterForm | null)[];
  extendable: boolean;
  users: ListForm<Record<UserField, string> | null>;
}

interface ParsedConfig {
  problems: Problem[];
  warnings: Problem[];
  form: ConfigForm | null;
  config: Config | null;
}

const CODE_PAGE_NAME = /^[a-z0-9][a-z0-9_-]{0,31}$/;
const PRINTER_ID = /^[a-z][a-z0-9_-]{0,31}$/;

class ConfigReader {
  private readonly yaml: YamlReader;

  constructor(text: string) {
    this.yaml = new YamlReader(text);
  }

  read(): ParsedConfig {
    const { problems, warnings } = this.yaml;
    if (problems.length > 0) {
      return { problems, warnings, form: null, config: null };
    }

    const root = this.yaml.root();
    if (!isMap(root)) {
      this.yaml.report([], root, 'Expected listen, port and printers at the top level.');
      return { problems, warnings, form: null, config: null };
    }
    this.yaml.checkKeys(
      root,
      [],
      ['listen', 'port', 'printers', 'users', ...Object.keys(VALUE_FORMATS)],
    );
    const listen = this.matching(
      root,
      [],
      'listen',
      isIpAddress,
      'an IP address, such as 127.0.0.1 or 0.0.0.0',
    );
    const port = this.integer(root, [], 'port');
    const { printers, forms, extendable } = this.printers(root);
    const access = this.access(root);

    const form = {
      listen: this.yaml.text(root, 'listen'),
      port: this.yaml.text(root, 'port'),
      printers: forms,
      extendable,
      ...access.form,
    };
    const config =
      problems.length > 0 || port === null || listen === null
        ? null
        : { listen, port, printers, ...access.config };
    return { problems, warnings, form, config };
  }

  private integer(map: YAMLMap, path: Path, key: keyof typeof LIMITS): number | null {
    const { min, max } = LIMITS[key];
    const inRange = (text: string) => {
      const value = parseInteger(text);
      return value !== null && value >= min && value <= max ? value : null;
    };
    return this.yaml.scalar(map, path, key, inRange, `a whole number from ${min} to ${max}`);
  }

  private boolean(map: YAMLMap, path: Path, key: PrinterField): boolean | null {
    return this.yaml.scalar(map, path, key, parseBoolean, 'true or false');
  }

  private matching(
    map: YAMLMap,
    path: Path,
    key: 'listen' | PrinterField | UserField | CodePageField,
    isValid: (text: string) => boolean,
    expected: string,
  ) {
    return this.yaml.scalar(map, path, key, (text) => (isValid(text) ? text : null), expected);
  }

  private printers(
    root: YAMLMap,
  ): Pick<Config, 'printers'> & Pick<ConfigForm, 'extendable'> & { forms: ConfigForm['printers'] } {
    const list = this.yaml.required(root, [], 'printers');
    if (list === null) {
      const extendable = isUnset(this.yaml.rawField(root, 'printers'));
      return { printers: [], forms: [], extendable };
    }
    if (!isSeq(list) || list.items.length === 0 || list.items.length > MAX_PRINTERS) {
      this.yaml.report(
        ['printers'],
        list,
        `printers must be a list of 1 to ${MAX_PRINTERS} printers.`,
      );
    }
    if (!isSeq(list)) {
      return { printers: [], forms: [], extendable: false };
    }

    const printers: PrinterConfig[] = [];
    const forms: ConfigForm['printers'] = [];
    for (const [i, item] of list.items.entries()) {
      const path = ['printers', i];
      const entry = this.yaml.resolve(item);
      if (!isMap(entry)) {
        this.yaml.report(
          path,
          entry,
          `Printer ${i + 1} must be a mapping with id, device and so on.`,
        );
        forms.push(null);
        continue;
      }
      const codePages = this.codePages(entry, path);
      forms.push(isAlias(item) ? null : this.printerForm(entry, codePages.form, codePages.choices));
      const printer = this.printer(entry, path, codePages.items, codePages.choices);
      if (!printer) {
        continue;
      }
      this.checkUnique(entry, path, printer, printers);
      printers.push(printer);
    }
    return { printers, forms, extendable: true };
  }

  private access(root: YAMLMap): {
    config: Pick<Config, AccessList>;
    form: Pick<ConfigForm, AccessList>;
  } {
    const hosts = this.values(root, 'allowed_hosts');
    const origins = this.values(root, 'allowed_origins');
    const users = this.users(root);
    const tokens = this.values(root, 'tokens_sha256');
    return {
      config: {
        allowed_hosts: hosts.items,
        allowed_origins: origins.items,
        users: users.items,
        tokens_sha256: tokens.items,
      },
      form: {
        allowed_hosts: hosts.form,
        allowed_origins: origins.form,
        users: users.form,
        tokens_sha256: tokens.form,
      },
    };
  }

  private values(root: YAMLMap, key: ValueList): { items: string[]; form: ListForm<string> } {
    const { pattern, expected } = VALUE_FORMATS[key];
    const { nodes, editable } = this.yaml.optionalList(root, key);
    const items = nodes.map((item, i) => {
      const node = this.yaml.resolve(item);
      const value = isScalar(node) && !isNull(node) ? scalarText(node) : '';
      if (!pattern.test(value)) {
        this.yaml.report([key, i], item, `${key} entry ${i + 1} must be ${expected}.`);
      }
      return value;
    });
    return { items, form: editable ? items : null };
  }

  private users(root: YAMLMap): { items: UserConfig[]; form: ConfigForm['users'] } {
    const { nodes, editable } = this.yaml.optionalList(root, 'users');
    const { items, forms } = this.yaml.mappings(
      nodes,
      ['users'],
      'User',
      USER_FIELDS,
      (entry, path) => this.user(entry, path),
    );
    return { items, form: editable ? forms : null };
  }

  private user(entry: YAMLMap, path: Path): UserConfig | null {
    this.yaml.checkKeys(entry, path, USER_FIELDS);
    const name = this.matching(
      entry,
      path,
      'name',
      (text) => USER_NAME.pattern.test(text),
      USER_NAME.expected,
    );
    const password_bcrypt = this.matching(
      entry,
      path,
      'password_bcrypt',
      (text) => PASSWORD_HASH.pattern.test(text),
      PASSWORD_HASH.expected,
    );
    return name === null || password_bcrypt === null ? null : { name, password_bcrypt };
  }

  private checkUnique(
    entry: YAMLMap,
    path: Path,
    { id, device }: PrinterConfig,
    earlier: readonly PrinterConfig[],
  ) {
    if (earlier.some((p) => p.id === id)) {
      this.yaml.report(
        [...path, 'id'],
        this.yaml.field(entry, 'id'),
        `Duplicate printer id: ${id}.`,
      );
    }
    if (device !== SIMULATED_DEVICE && earlier.some((p) => p.device === device)) {
      this.yaml.report(
        [...path, 'device'],
        this.yaml.field(entry, 'device'),
        `Duplicate device: ${device}.`,
      );
    }
  }

  private printerForm(
    entry: YAMLMap,
    code_pages: PrinterForm['code_pages'],
    code_page_choices: PrinterForm['code_page_choices'],
  ): PrinterForm {
    const fields = this.yaml.texts(entry, PRINTER_FIELDS);
    return {
      ...fields,
      code_page: fields.code_page || ASCII_CODE_PAGE,
      code_pages,
      code_page_choices,
    };
  }

  private codePage(
    entry: YAMLMap,
    path: Path,
    choices: PrinterForm['code_page_choices'],
  ): string | null {
    return this.yaml.optional(entry, 'code_page', ASCII_CODE_PAGE, () =>
      this.matching(
        entry,
        path,
        'code_page',
        (text) => text === ASCII_CODE_PAGE || choices.some(({ name }) => name === text),
        'ascii or one of the code_pages of the printer',
      ),
    );
  }

  private codePages(
    entry: YAMLMap,
    path: Path,
  ): {
    items: CodePageConfig[];
    form: PrinterForm['code_pages'];
    choices: PrinterForm['code_page_choices'];
  } {
    const { nodes, editable } = this.yaml.optionalList(entry, 'code_pages', path);
    const listPath = [...path, 'code_pages'];
    if (nodes.length > MAX_CODE_PAGES) {
      this.yaml.report(listPath, entry, `code_pages can have up to ${MAX_CODE_PAGES} entries.`);
    }
    const names = new Set(['', ASCII_CODE_PAGE]);
    const choices: PrinterForm['code_page_choices'] = [];
    const parse = (page: YAMLMap, pagePath: Path, earlier: readonly CodePageConfig[]) => {
      const { name, description } = this.yaml.texts(page, CODE_PAGE_FIELDS);
      if (!names.has(name)) {
        names.add(name);
        choices.push({ name, description });
      }
      const parsed = this.codePageEntry(page, pagePath);
      if (parsed && earlier.some((p) => p.name === parsed.name)) {
        this.yaml.report([...pagePath, 'name'], page, `Duplicate code page: ${parsed.name}.`);
      }
      return parsed;
    };
    const { items, forms } = this.yaml.mappings(
      nodes,
      listPath,
      'Code page',
      CODE_PAGE_FIELDS,
      parse,
    );
    return { items, form: editable ? forms : null, choices };
  }

  private codePageEntry(page: YAMLMap, path: Path): CodePageConfig | null {
    this.yaml.checkKeys(page, path, CODE_PAGE_FIELDS);
    const name = this.matching(
      page,
      path,
      'name',
      (text) => CODE_PAGE_NAME.test(text) && text !== ASCII_CODE_PAGE,
      'a lowercase code page name, such as cp852, except ascii',
    );
    const warning = name === null ? null : codePageNameWarning(name);
    if (warning !== null) {
      this.yaml.warn([...path, 'name'], this.yaml.field(page, 'name'), warning);
    }
    const number = this.integer(page, path, 'number');
    const description = this.yaml.optional(page, 'description', '', () =>
      this.matching(
        page,
        path,
        'description',
        (text) => new TextEncoder().encode(text).length <= MAX_DESCRIPTION_BYTES,
        `a text of at most ${MAX_DESCRIPTION_BYTES} bytes`,
      ),
    );
    return name === null || number === null || description === null
      ? null
      : { name, number, description };
  }

  private printer(
    entry: YAMLMap,
    path: Path,
    code_pages: CodePageConfig[],
    choices: PrinterForm['code_page_choices'],
  ): PrinterConfig | null {
    this.yaml.checkKeys(entry, path, PRINTER_KEYS);
    const id = this.matching(
      entry,
      path,
      'id',
      (text) => PRINTER_ID.test(text),
      '1 to 32 characters: a lowercase letter, then lowercase letters, digits, _ or -',
    );
    const device = this.matching(
      entry,
      path,
      'device',
      isDevice,
      'capture, usblp: and a path below /dev, such as usblp:/dev/usb/lp0, or tcp: with an IPv4 address and port, such as tcp:192.168.1.50:9100',
    );
    const characters_per_line = this.integer(entry, path, 'characters_per_line');
    const dots_per_line = this.integer(entry, path, 'dots_per_line');
    const feed_lines = this.integer(entry, path, 'feed_lines');
    const initialize = this.boolean(entry, path, 'initialize');
    const cash_drawer = this.boolean(entry, path, 'cash_drawer');
    const cancel_kanji = this.yaml.optional(entry, 'cancel_kanji', false, () =>
      this.boolean(entry, path, 'cancel_kanji'),
    );
    const code_page = this.codePage(entry, path, choices);
    if (
      id === null ||
      device === null ||
      characters_per_line === null ||
      dots_per_line === null ||
      feed_lines === null ||
      initialize === null ||
      cash_drawer === null ||
      cancel_kanji === null ||
      code_page === null
    ) {
      return null;
    }
    return {
      id,
      device,
      characters_per_line,
      dots_per_line,
      feed_lines,
      initialize,
      cash_drawer,
      cancel_kanji,
      code_page,
      code_pages,
    };
  }
}

export function parseConfig(text: string): ParsedConfig {
  return new ConfigReader(text).read();
}
