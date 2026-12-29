<script lang="ts">
  import TextField from 'hurka-uniforma/components/fields/TextField';
  import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
  import { addPrinter, unusedUsbDevice } from '../../lib/config/addPrinter';
  import { MAX_PRINTERS, type CodePageField, type ValueList } from '../../lib/config/config';
  import type { ConfigForm } from '../../lib/config/configFile';
  import type { Path, Problem } from '../../lib/yaml/problem';
  import { appendItem, removeItem, setValue, type TextChange } from '../../lib/yaml/yamlEdit';
  import PrinterFields from './PrinterFields.svelte';
  import SecretGenerator from './SecretGenerator.svelte';
  import UserFields from './UserFields.svelte';
  import ValueListFields from './ValueListFields.svelte';

  interface Props {
    form: ConfigForm;
    problems: Problem[];
    warnings: Problem[];
    running: Printer[] | null;
    targetId: string | null;
    onEdit: (change: TextChange) => void;
  }

  let { form, problems, warnings, running, targetId, onEdit }: Props = $props();

  const LISTEN_ADDRESSES = ['127.0.0.1', '0.0.0.0'];

  const { listen, port, printers, extendable, users } = $derived(form);
  const freeUsbDevice = $derived(unusedUsbDevice(printers));

  const set = (path: Path, value: string | boolean) =>
    onEdit((text) => setValue(text, path, value));
  const messageAt = (list: Problem[], path: Path) =>
    list.find((p) => path.every((key, i) => p.path[i] === key))?.message;
  const errorAt = (...path: Path) => messageAt(problems, path);
  const remove = (path: Path) => onEdit((text) => removeItem(text, path));
  const valueList = (key: ValueList) => ({
    field: key,
    values: form[key],
    errorAt: (i: number) => errorAt(key, i),
    onChange: (i: number, value: string) => set([key, i], value.trim()),
    onAdd: () => onEdit((text) => appendItem(text, [key], '')),
    onRemove: (i: number) => remove([key, i]),
  });
  const codePageList = (printer: number) => {
    const list = ['printers', printer, 'code_pages'];
    return {
      errorAt: (i: number, field: CodePageField) => errorAt(...list, i, field),
      warningAt: (i: number, field: CodePageField) => messageAt(warnings, [...list, i, field]),
      onChange: (i: number, field: CodePageField, value: string) => set([...list, i, field], value),
      onAdd: () =>
        onEdit((text) => appendItem(text, list, { name: '', number: '', description: '' })),
      onRemove: (i: number) => remove([...list, i]),
    };
  };
</script>

<div class="vstack gap-3">
  {#each printers as printer, i}
    <PrinterFields
      index={i}
      values={printer}
      running={running?.find((p) => p.id === printer?.id) ?? null}
      targeted={targetId !== null && printer?.id === targetId}
      unusedUsbDevice={freeUsbDevice}
      errorAt={(field) => errorAt('printers', i, field)}
      onChange={(field, value) => set(['printers', i, field], value)}
      codePageList={codePageList(i)}
      onRemove={printers.length > 1 ? () => remove(['printers', i]) : null}
    />
  {/each}
  {#if !extendable}
    <p class="hk-panel mb-0">
      Make <code>printers</code> a list in the YAML text to add printers here.
    </p>
  {/if}
  <button
    type="button"
    class="btn btn-outline-secondary"
    disabled={!extendable || printers.length >= MAX_PRINTERS}
    onclick={() => onEdit((text) => addPrinter(text, printers))}
  >
    Add printer
  </button>
  <section class="hk-panel vstack gap-3">
    <h3 class="h5 m-0">Server</h3>
    <TextField
      label="Listen address"
      help="127.0.0.1 accepts only connections from the same machine. In Docker it must be 0.0.0.0."
      suggestions={LISTEN_ADDRESSES}
      value={listen}
      error={errorAt('listen')}
      onChange={(value) => set(['listen'], value.trim())}
    />
    <TextField
      label="Port"
      numeric
      value={port}
      error={errorAt('port')}
      onChange={(value) => set(['port'], value)}
    />
  </section>
  <section class="hk-panel vstack gap-4">
    <h3 class="h5 m-0">Access</h3>
    <UserFields
      {users}
      errorAt={(i, field) => errorAt('users', i, field)}
      onChange={(i, field, value) => set(['users', i, field], value)}
      onAdd={() => onEdit((text) => appendItem(text, ['users'], { name: '', password_bcrypt: '' }))}
      onRemove={(i) => remove(['users', i])}
    />
    <ValueListFields
      title="Tokens"
      itemLabel="Token hash"
      placeholder="SHA-256 hash of the token"
      {...valueList('tokens_sha256')}
    >
      {#snippet help()}
        For Bearer authentication.
      {/snippet}
      {#snippet tools(i: number)}
        <SecretGenerator kind="token" onHash={(hash) => set(['tokens_sha256', i], hash)} />
      {/snippet}
    </ValueListFields>
    <ValueListFields
      title="Allowed hosts"
      itemLabel="Host"
      placeholder="print.example.com"
      {...valueList('allowed_hosts')}
    >
      {#snippet help()}
        Names Tlačič can be opened on. IP addresses and names without a dot, such as localhost,
        always work.
      {/snippet}
    </ValueListFields>
    <ValueListFields
      title="Allowed origins"
      itemLabel="Origin"
      placeholder="https://app.example.com"
      {...valueList('allowed_origins')}
    >
      {#snippet help()}
        Web pages on other addresses that can call Tlačič from a browser, such as this app when it
        is served separately.
      {/snippet}
    </ValueListFields>
  </section>
</div>
