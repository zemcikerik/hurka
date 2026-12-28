import { isAlias, isMap, isScalar, isSeq, type YAMLMap } from 'yaml';
import type { Path, Problem } from '../yaml/problem';
import { YamlReader } from '../yaml/yamlReader';
import { isNull, isUnset, parseBoolean, parseInteger, scalarText } from '../yaml/yamlScalar';
import { isIpAddress, PASSWORD_HASH, USER_NAME, VALUE_FORMATS } from './accessFormat';
import {
  LIMITS,
  MAX_PRINTERS,
  PRINTER_FIELDS,
  USER_FIELDS,
  type AccessList,
  type Config,
  type PrinterConfig,
  type PrinterField,
  type UserConfig,
  type UserField,
  type ValueList,
} from './config';
import { isDevice, SIMULATED_DEVICE } from './device';

type ListForm<T> = T[] | null;

export interface ConfigForm extends Record<ValueList, ListForm<string>> {
  listen: string;
  port: string;
  printers: (Record<PrinterField, string> | null)[];
  extendable: boolean;
  users: ListForm<Record<UserField, string> | null>;
}

interface ParsedConfig {
  problems: Problem[];
  form: ConfigForm | null;
  config: Config | null;
}

const PRINTER_ID = /^[a-z][a-z0-9_-]{0,31}$/;

class ConfigReader {
  private readonly yaml: YamlReader;

  constructor(text: string) {
    this.yaml = new YamlReader(text);
  }

  read(): ParsedConfig {
    const { problems } = this.yaml;
    if (problems.length > 0) {
      return { problems, form: null, config: null };
    }

    const root = this.yaml.root();
    if (!isMap(root)) {
      this.yaml.report([], root, 'Expected listen, port and printers at the top level.');
      return { problems, form: null, config: null };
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
    return { problems, form, config };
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
    key: 'listen' | PrinterField | UserField,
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
      forms.push(isAlias(item) ? null : this.printerForm(entry));
      const printer = this.printer(entry, path);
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

  private optionalList(root: YAMLMap, key: string): { nodes: unknown[]; editable: boolean } {
    const raw = this.yaml.rawField(root, key);
    if (isUnset(raw)) {
      return { nodes: [], editable: true };
    }
    const list = this.yaml.resolve(raw);
    if (isScalar(list) && isNull(list)) {
      return { nodes: [], editable: false };
    }
    if (!isSeq(list)) {
      this.yaml.report([key], raw, `${key} must be a list.`);
      return { nodes: [], editable: false };
    }
    return { nodes: list.items, editable: !isAlias(raw) };
  }

  private values(root: YAMLMap, key: ValueList): { items: string[]; form: ListForm<string> } {
    const { pattern, expected } = VALUE_FORMATS[key];
    const { nodes, editable } = this.optionalList(root, key);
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
    const { nodes, editable } = this.optionalList(root, 'users');
    const items: UserConfig[] = [];
    const forms: (Record<UserField, string> | null)[] = [];
    for (const [i, item] of nodes.entries()) {
      const path = ['users', i];
      const entry = this.yaml.resolve(item);
      if (!isMap(entry)) {
        this.yaml.report(
          path,
          entry,
          `User ${i + 1} must be a mapping with name and password_bcrypt.`,
        );
        forms.push(null);
        continue;
      }
      forms.push(isAlias(item) ? null : this.userForm(entry));
      const user = this.user(entry, path);
      if (user) {
        items.push(user);
      }
    }
    return { items, form: editable ? forms : null };
  }

  private userForm(entry: YAMLMap): Record<UserField, string> {
    return {
      name: this.yaml.text(entry, 'name'),
      password_bcrypt: this.yaml.text(entry, 'password_bcrypt'),
    };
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

  private printerForm(entry: YAMLMap): Record<PrinterField, string> {
    return Object.fromEntries(
      PRINTER_FIELDS.map((key) => [key, this.yaml.text(entry, key)]),
    ) as Record<PrinterField, string>;
  }

  private printer(entry: YAMLMap, path: Path): PrinterConfig | null {
    this.yaml.checkKeys(entry, path, PRINTER_FIELDS);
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
    if (
      id === null ||
      device === null ||
      characters_per_line === null ||
      dots_per_line === null ||
      feed_lines === null ||
      initialize === null ||
      cash_drawer === null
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
    };
  }
}

export function parseConfig(text: string): ParsedConfig {
  return new ConfigReader(text).read();
}
