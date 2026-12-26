<script lang="ts">
  import TextField from 'hurka-uniforma/components/fields/TextField';
  import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
  import { addPrinter, unusedUsbDevice } from '../../lib/config/addPrinter';
  import { appendItem } from '../../lib/config/appendItem';
  import { MAX_PRINTERS, type AccessList, type ValueList } from '../../lib/config/config';
  import { removeItem, setValue, type TextChange } from '../../lib/config/configEdit';
  import type { ConfigForm } from '../../lib/config/configFile';
  import type { Path, Problem } from '../../lib/yaml/problem';
  import PrinterFields from './PrinterFields.svelte';
  import SecretGenerator from './SecretGenerator.svelte';
  import UserFields from './UserFields.svelte';
  import ValueListFields from './ValueListFields.svelte';

  interface Props {
    form: ConfigForm;
    problems: Problem[];
    running: Printer[] | null;
    targetId: string | null;
    onEdit: (change: TextChange) => void;
  }

  let { form, problems, running, targetId, onEdit }: Props = $props();

  const LISTEN_ADDRESSES = ['127.0.0.1', '0.0.0.0'];

  const { listen, port, printers, extendable, users } = $derived(form);
  const freeUsbDevice = $derived(unusedUsbDevice(printers));

  const set = (path: Path, value: string | boolean) =>
    onEdit((text) => setValue(text, path, value));
  const errorAt = (...path: Path) =>
    problems.find((p) => path.every((key, i) => p.path[i] === key))?.message;
  const removeEntry = (key: AccessList, index: number) => {
    const last = form[key]?.length === 1;
    onEdit((text) => removeItem(text, last ? [key] : [key, index]));
  };
  const valueList = (key: ValueList) => ({
    field: key,
    values: form[key],
    errorAt: (i: number) => errorAt(key, i),
    onChange: (i: number, value: string) => set([key, i], value.trim()),
    onAdd: () => onEdit((text) => appendItem(text, key, '')),
    onRemove: (i: number) => removeEntry(key, i),
  });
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
      onRemove={
        printers.length > 1 ? () => onEdit((text) => removeItem(text, ['printers', i])) : null
      }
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
      onAdd={() => onEdit((text) => appendItem(text, 'users', { name: '', password_bcrypt: '' }))}
      onRemove={(i) => removeEntry('users', i)}
    />
    <ValueListFields
      title="Tokens"
      itemLabel="Token hash"
      placeholder="SHA-256 hash of the token"
      {...valueList('tokens_sha256')}
    >
      {#snippet help()}
        For Bearer authentication. Generate a token below, or enter the hash of a long random one
        from
        <code>printf %s TOKEN | sha256sum</code>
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
