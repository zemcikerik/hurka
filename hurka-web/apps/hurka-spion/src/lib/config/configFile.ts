import { isAlias, isMap, isSeq, type YAMLMap } from 'yaml';
import type { Path, Problem } from '../yaml/problem';
import { YamlReader } from '../yaml/yamlReader';
import { isUnset, parseBoolean, parseInteger } from '../yaml/yamlScalar';
import {
  LIMITS,
  MAX_PRINTERS,
  PRINTER_FIELDS,
  type Config,
  type PrinterConfig,
  type PrinterField,
} from './config';
import { SIMULATED_DEVICE } from './device';

export interface ConfigForm {
  port: string;
  printers: (Record<PrinterField, string> | null)[];
  extendable: boolean;
}

interface ParsedConfig {
  problems: Problem[];
  form: ConfigForm | null;
  config: Config | null;
}

const PRINTER_ID = /^[a-z][a-z0-9_-]{0,31}$/;
const DEVICE = /^(capture|usblp:\/dev\/[!-~]+)$/;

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
      this.yaml.report([], root, 'Expected port and printers at the top level.');
      return { problems, form: null, config: null };
    }
    this.yaml.checkKeys(root, [], ['port', 'printers']);
    const port = this.integer(root, [], 'port');
    const { printers, forms, extendable } = this.printers(root);

    const form = { port: this.yaml.text(root, 'port'), printers: forms, extendable };
    const config = problems.length > 0 || port === null ? null : { port, printers };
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

  private matching(map: YAMLMap, path: Path, key: PrinterField, pattern: RegExp, expected: string) {
    return this.yaml.scalar(map, path, key, (text) => (pattern.test(text) ? text : null), expected);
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
      PRINTER_ID,
      '1 to 32 characters: a lowercase letter, then lowercase letters, digits, _ or -',
    );
    const device = this.matching(
      entry,
      path,
      'device',
      DEVICE,
      'capture, or usblp: and a path below /dev, such as usblp:/dev/usb/lp0',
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
