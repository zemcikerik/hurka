<script lang="ts">
  import TextField from 'hurka-uniforma/components/fields/TextField';
  import { MAX_CODE_PAGES, type CodePageField } from '../../lib/config/config';
  import type { PrinterForm } from '../../lib/config/configFile';
  import ListFields from './ListFields.svelte';

  interface Props {
    pages: PrinterForm['code_pages'];
    errorAt: (index: number, field: CodePageField) => string | undefined;
    warningAt: (index: number, field: CodePageField) => string | undefined;
    onChange: (index: number, field: CodePageField, value: string) => void;
    onAdd: () => void;
    onRemove: (index: number) => void;
  }

  let { pages, errorAt, warningAt, onChange, onAdd, onRemove }: Props = $props();
</script>

<ListFields
  field="code_pages"
  title="Code pages"
  itemLabel="code page"
  help="What the printer supports besides ASCII, with the numbers from its self-test page or manual."
  items={pages}
  max={MAX_CODE_PAGES}
  {onAdd}
  {onRemove}
>
  {#snippet entry(page, i)}
    {#if page}
      <div class="row g-2">
        <div class="col-8">
          <TextField
            label="Name"
            help={warningAt(i, 'name') ?? 'Such as cp852 or cp1250.'}
            value={page.name}
            error={errorAt(i, 'name')}
            onChange={(value) => onChange(i, 'name', value.trim())}
          />
        </div>
        <div class="col-4">
          <TextField
            label="Number"
            numeric
            value={page.number}
            error={errorAt(i, 'number')}
            onChange={(value) => onChange(i, 'number', value.trim())}
          />
        </div>
      </div>
      <TextField
        label="Description"
        help="Optional, shown when printing."
        value={page.description}
        error={errorAt(i, 'description')}
        onChange={(value) => onChange(i, 'description', value)}
      />
    {:else}
      <p class="m-0">Edit this code page in the YAML text.</p>
    {/if}
  {/snippet}
</ListFields>
