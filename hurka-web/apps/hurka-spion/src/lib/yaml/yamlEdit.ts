import { isAlias, isNode, isScalar, isSeq, stringify, visit, type Document, type Node } from 'yaml';
import type { Path } from './problem';
import { parseYaml, serialize } from './yamlDocument';
import { isUnset } from './yamlScalar';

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

export function appendItem(text: string, path: Path, item: object | string): string {
  const doc = parseYaml(text);
  const value = doc.getIn(path, true);
  const list = isAlias(value) ? value.resolve(doc) : value;
  if (isSeq(list)) {
    if (list.items.length === 0) {
      list.flow = false;
    }
    list.add(doc.createNode(item));
  } else if (isUnset(value)) {
    const created = doc.createNode([item]);
    if (isScalar(value)) {
      created.commentBefore =
        [value.commentBefore, value.comment].filter(Boolean).join('\n') || null;
    }
    doc.setIn(path, created);
  } else {
    return text;
  }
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

export function removeItem(text: string, itemPath: Path): string {
  const doc = parseYaml(text);
  const listPath = itemPath.slice(0, -1);
  const list = doc.getIn(listPath, true);
  const path = isSeq(list) && list.items.length === 1 ? listPath : itemPath;
  const removed = doc.getIn(path, true);
  if (isNode(removed)) {
    keepAnchors(doc, removed);
  }
  doc.deleteIn(path);
  return serialize(doc, text);
}
