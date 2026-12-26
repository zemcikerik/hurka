import { Marked, type Tokens } from 'marked';
import type { Attachment } from './attachment';
import { escapeHtml } from './escapeHtml';

const DATA_IMAGE = /^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=\s]+$/i;

export function renderMarkdown(source: string, attachments: readonly Attachment[] = []): string {
  const byRef = new Map(attachments.map((a) => [a.ref, a]));
  const marked = new Marked({ breaks: true });
  marked.use({
    renderer: {
      html({ text }: Tokens.HTML | Tokens.Tag) {
        return escapeHtml(text);
      },
      link({ tokens }: Tokens.Link) {
        return `<span class="md-link">${this.parser.parseInline(tokens)}</span>`;
      },
      image({ href, text }: Tokens.Image) {
        const attachment = byRef.get(href);
        if (attachment) {
          return `<img src="${attachment.url}" alt="${escapeHtml(text)}" width="${attachment.width}" height="${attachment.height}">`;
        }
        if (DATA_IMAGE.test(href)) {
          return `<img src="${escapeHtml(href)}" alt="${escapeHtml(text)}">`;
        }
        return `<span class="md-missing-image">[${escapeHtml(text || 'image')}]</span>`;
      },
      tablecell(token: Tokens.TableCell) {
        const tag = token.header ? 'th' : 'td';
        const cls = token.align ? ` class="md-${token.align}"` : '';
        return `<${tag}${cls}>${this.parser.parseInline(token.tokens)}</${tag}>\n`;
      },
      checkbox({ checked }: Tokens.Checkbox) {
        return `<span class="md-check">${checked ? '[x]' : '[ ]'}</span> `;
      },
    },
  });
  return marked.parse(source) as string;
}
