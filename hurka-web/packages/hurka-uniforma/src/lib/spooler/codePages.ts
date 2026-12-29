import * as v from 'valibot';

export const ASCII_CODE_PAGE = 'ascii';

export const CodePageSchema = v.object({
  name: v.string(),
  number: v.number(),
  description: v.string(),
  characters: v.string(),
});

export type CodePage = v.InferOutput<typeof CodePageSchema>;
type CodePageText = Pick<CodePage, 'name' | 'description'>;

export function codePageOptions(
  pages: readonly CodePageText[],
): { value: string; label: string }[] {
  return [
    { value: ASCII_CODE_PAGE, label: 'ASCII only' },
    ...pages.map(({ name, description }) => ({
      value: name,
      label: description ? `${description} (${name})` : name,
    })),
  ];
}

export function codePageLabel(name: string, pages: readonly CodePageText[]): string {
  return codePageOptions(pages).find((option) => option.value === name)?.label ?? name;
}
