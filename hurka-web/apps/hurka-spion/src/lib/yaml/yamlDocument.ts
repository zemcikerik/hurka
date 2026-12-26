import { parseDocument, type Document, type Tags } from 'yaml';

const NUMBER_TAGS = ['tag:yaml.org,2002:int', 'tag:yaml.org,2002:float'];

const keepNumberText = (tags: Tags): Tags =>
  tags.map((tag) => {
    if (typeof tag === 'string' || tag.collection || !NUMBER_TAGS.includes(tag.tag)) {
      return tag;
    }
    const { stringify: write } = tag;
    return { ...tag, stringify: (node, ...rest) => node.source ?? write?.(node, ...rest) ?? '' };
  });

export const parseYaml = (text: string) => parseDocument(text, { customTags: keepNumberText });

export function serialize(doc: Document, original: string): string {
  const dash = /^printers:[^\n]*\n(?:[ \t]*(?:#[^\n]*)?\r?\n)*( *)-/m.exec(original)?.[1];
  const text = doc.toString({
    lineWidth: 0,
    flowCollectionPadding: /\[ \S/.test(original),
    indentSeq: dash !== '',
    indent: dash ? dash.length : 2,
  });
  return original.includes('\r\n') ? text.replace(/\r?\n/g, '\r\n') : text;
}
