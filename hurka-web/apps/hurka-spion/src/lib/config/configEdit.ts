import { isAlias, isNode, isScalar, stringify, visit, type Document, type Node } from 'yaml';
import type { Path } from '../yaml/problem';
import { parseYaml, serialize } from '../yaml/yamlDocument';

export type TextChange = (text: string) => string;

function toValue(input: string | boolean): string | number | boolean {
  return typeof input === 'string' && /^(0|[1-9]\d{0,8})$/.test(input) ? Number(input) : input;
}

export function setValue(text: string, path: Path, input: string | boolean): string {
  const value = toValue(input);
  const doc = parseYaml(text);
  const node = doc.getIn(path, true);
  const range = isScalar(node) || isAlias(node) ? node.range : null;
  if (range) {
    const [start, end] = range;
    const gap = /[\s[{,]/.test(text[start - 1] ?? '\n') ? '' : ' ';
    const literal = stringify(value, { lineWidth: 0 }).trimEnd();
    const next = text.slice(0, start) + gap + literal + text.slice(end);
    const check = parseYaml(next);
    if (check.errors.length === 0 && check.getIn(path) === value) {
      return next;
    }
  }
  if (isScalar(node)) {
    delete node.source;
  }
  doc.setIn(path, value);
  return serialize(doc, text);
}

function keepAnchors(doc: Document, removed: Node) {
  const inside = new Set<Node>();
  visit(removed, { Node: (_, node) => void inside.add(node) });
  visit(doc, {
    Node: (_, node) => {
      if (node === removed) {
        return visit.SKIP;
      }
      const target = isAlias(node) ? node.resolve(doc) : undefined;
      return target && inside.has(target) ? (target.clone() as Node) : undefined;
    },
  });
}

export function removeItem(text: string, path: Path): string {
  const doc = parseYaml(text);
  const removed = doc.getIn(path, true);
  if (isNode(removed)) {
    keepAnchors(doc, removed);
  }
  doc.deleteIn(path);
  return serialize(doc, text);
}
