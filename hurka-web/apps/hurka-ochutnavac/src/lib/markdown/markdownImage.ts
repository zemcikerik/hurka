export function imageMarkdown(fileName: string, ref: string): string {
  const alt = fileName.replace(/\.[a-z0-9]+$/i, '').replace(/[[\]]/g, '');
  return `![${alt}](${ref})`;
}

export function unusedImageRef(content: string, first: number): { ref: string; n: number } {
  let n = first;
  while (content.includes(`img:${n}`)) {
    n++;
  }
  return { ref: `img:${n}`, n };
}

export function insertBlock(content: string, start: number, end: number, block: string): string {
  const before = content.slice(0, start);
  const after = content.slice(end);
  const lead = before === '' || before.endsWith('\n') ? '' : '\n';
  const trail = after.startsWith('\n') ? '' : '\n';
  return before + lead + block + trail + after;
}
