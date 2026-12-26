import { isAlias, isScalar, isSeq } from 'yaml';
import { parseYaml, serialize } from '../yaml/yamlDocument';
import { isUnset } from '../yaml/yamlScalar';
import type { AccessList, PrinterConfig, UserConfig } from './config';

export function appendItem(
  text: string,
  key: 'printers' | AccessList,
  item: PrinterConfig | UserConfig | string,
): string {
  const doc = parseYaml(text);
  const value = doc.get(key, true);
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
    doc.set(key, created);
  } else {
    return text;
  }
  return serialize(doc, text);
}
