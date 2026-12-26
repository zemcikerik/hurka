import { isAlias, isScalar, LineCounter, parseDocument, type Document, type YAMLMap } from 'yaml';
import type { Path, Problem } from './problem';
import { isNull, scalarText } from './yamlScalar';

/** Reads the values of a YAML text and collects every problem on the way. */
export class YamlReader {
  readonly problems: Problem[];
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

  /** The node itself, or the one that an alias stands for. */
  resolve(node: unknown): unknown {
    return isAlias(node) ? node.resolve(this.doc) : node;
  }

  report(path: Path, node: unknown, message: string): void {
    const range = (node as { range?: [number, number, number] | null } | null | undefined)?.range;
    this.problems.push({ message, path, line: range ? this.lineAt(range[0]) : null });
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

  private lineAt(offset: number): number {
    return this.lines.linePos(offset).line;
  }
}
