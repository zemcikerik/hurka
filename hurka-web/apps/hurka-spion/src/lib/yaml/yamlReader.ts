import {
  isAlias,
  isMap,
  isScalar,
  isSeq,
  LineCounter,
  parseDocument,
  type Document,
  type YAMLMap,
} from 'yaml';
import type { Path, Problem } from './problem';
import { isNull, isUnset, scalarText } from './yamlScalar';

export class YamlReader {
  readonly problems: Problem[];
  readonly warnings: Problem[] = [];
  private readonly doc: Document.Parsed;
  private readonly lines = new LineCounter();

  constructor(text: string) {
    this.doc = parseDocument(text, { lineCounter: this.lines, prettyErrors: false });
    this.problems = this.doc.errors.map(({ message, pos }) => ({
      message,
      path: [],
      line: this.lineAt(pos[0]),
    }));
  }

  root(): unknown {
    return this.resolve(this.doc.contents);
  }

  resolve(node: unknown): unknown {
    return isAlias(node) ? node.resolve(this.doc) : node;
  }

  report(path: Path, node: unknown, message: string): void {
    this.problems.push({ message, path, line: this.lineOf(node) });
  }

  warn(path: Path, node: unknown, message: string): void {
    this.warnings.push({ message, path, line: this.lineOf(node) });
  }

  checkKeys(map: YAMLMap, path: Path, allowed: readonly string[]): void {
    for (const { key } of map.items) {
      const name = isScalar(key) ? scalarText(key) : null;
      if (name === null || !allowed.includes(name)) {
        this.report(path, key, `Unexpected field: ${name ?? 'not a name'}.`);
      }
    }
  }

  field(map: YAMLMap, key: string): unknown {
    return this.resolve(this.rawField(map, key));
  }

  rawField(map: YAMLMap, key: string): unknown {
    return map.items.find((p) => isScalar(p.key) && scalarText(p.key) === key)?.value;
  }

  /** The field as it is spelled, or an empty text without one. */
  text(map: YAMLMap, key: string): string {
    const node = this.field(map, key);
    return isScalar(node) && !isNull(node) ? scalarText(node) : '';
  }

  /** The value's node, or null after reporting that it is missing. */
  required(map: YAMLMap, path: Path, key: string): unknown {
    const node = this.field(map, key);
    if (node !== undefined && node !== null && !(isScalar(node) && isNull(node))) {
      return node;
    }
    this.report([...path, key], node ?? map, `Missing value: ${key}.`);
    return null;
  }

  /** The parsed value, or null after reporting that it is missing or not as expected. */
  scalar<T>(
    map: YAMLMap,
    path: Path,
    key: string,
    parse: (text: string) => T | null,
    expected: string,
  ): T | null {
    const node = this.required(map, path, key);
    if (node === null) {
      return null;
    }
    const value = isScalar(node) ? parse(scalarText(node)) : null;
    if (value === null) {
      this.report([...path, key], node, `${key} must be ${expected}.`);
    }
    return value;
  }

  optional<T>(map: YAMLMap, key: string, fallback: T, parse: () => T | null): T | null {
    return isUnset(this.field(map, key)) ? fallback : parse();
  }

  texts<K extends string>(map: YAMLMap, keys: readonly K[]): Record<K, string> {
    return Object.fromEntries(keys.map((key) => [key, this.text(map, key)])) as Record<K, string>;
  }

  optionalList(
    root: YAMLMap,
    key: string,
    path: Path = [],
  ): { nodes: unknown[]; editable: boolean } {
    const raw = this.rawField(root, key);
    if (isUnset(raw)) {
      return { nodes: [], editable: true };
    }
    const list = this.resolve(raw);
    if (isScalar(list) && isNull(list)) {
      return { nodes: [], editable: false };
    }
    if (!isSeq(list)) {
      this.report([...path, key], raw, `${key} must be a list.`);
      return { nodes: [], editable: false };
    }
    return { nodes: list.items, editable: !isAlias(raw) };
  }

  mappings<K extends string, T>(
    nodes: unknown[],
    listPath: Path,
    label: string,
    fields: readonly [K, K, ...K[]],
    parse: (entry: YAMLMap, path: Path, earlier: readonly T[]) => T | null,
  ): { items: T[]; forms: (Record<K, string> | null)[] } {
    const items: T[] = [];
    const forms: (Record<K, string> | null)[] = [];
    for (const [i, item] of nodes.entries()) {
      const path = [...listPath, i];
      const entry = this.resolve(item);
      if (!isMap(entry)) {
        this.report(
          path,
          entry,
          `${label} ${i + 1} must be a mapping with ${fields[0]} and ${fields[1]}.`,
        );
        forms.push(null);
        continue;
      }
      forms.push(isAlias(item) ? null : this.texts(entry, fields));
      const parsed = parse(entry, path, items);
      if (parsed !== null) {
        items.push(parsed);
      }
    }
    return { items, forms };
  }

  private lineOf(node: unknown): number | null {
    const range = (node as { range?: [number, number, number] | null } | null | undefined)?.range;
    return range ? this.lineAt(range[0]) : null;
  }

  private lineAt(offset: number): number {
    return this.lines.linePos(offset).line;
  }
}
