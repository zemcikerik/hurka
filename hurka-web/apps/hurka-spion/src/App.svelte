<script lang="ts">
  import ConnectionDialog from 'hurka-uniforma/components/connection/ConnectionDialog';
  import ToastStack from 'hurka-uniforma/components/feedback/ToastStack';
  import Segmented from 'hurka-uniforma/components/fields/Segmented';
  import AppHeader from 'hurka-uniforma/components/layout/AppHeader';
  import { connectionStatus } from 'hurka-uniforma/lib/connection/connectionStatus';
  import { readChoice, writePref } from 'hurka-uniforma/lib/prefs/prefs';
  import { Spooler } from 'hurka-uniforma/state/spooler/spooler';
  import icon from './assets/icon.png';
  import ConfigView from './components/config/ConfigView.svelte';
  import PrintersView from './components/printers/PrintersView.svelte';
  import { ConfigDraft } from './state/configDraft.svelte';

  const VIEWS = [
    { value: 'printers', label: 'Printers' },
    { value: 'config', label: 'Configuration' },
  ] as const;

  type View = (typeof VIEWS)[number]['value'];

  const spooler = new Spooler();
  const { printers } = spooler;
  const config = new ConfigDraft();

  let view = $state(
    readChoice<View>(
      'view',
      VIEWS.map((v) => v.value),
      'printers',
    ),
  );
  let targetId = $state<string | null>(null);
  let showSettings = $state(false);

  const selectView = (next: View, printerId: string | null = null) => {
    view = next;
    targetId = printerId;
    writePref('view', next);
  };
  const openSettings = () => {
    showSettings = true;
  };
</script>

<AppHeader
  title="Húrka Špión"
  picture={icon}
  connection={connectionStatus(printers.data, printers.error)}
  onOpenSettings={openSettings}
/>
<main class="container-xxl px-3 px-md-4 pb-5 vstack gap-4">
  <Segmented options={VIEWS} bind:value={() => view, (next) => selectView(next)} />
  {#if view === 'printers'}
    <PrintersView
      {spooler}
      onOpenSettings={openSettings}
      onConfigure={(id) => selectView('config', id)}
    />
  {:else}
    <ConfigView {config} running={printers.data} {targetId} />
  {/if}
</main>
{#if showSettings}
  <ConnectionDialog onClosed={() => (showSettings = false)} />
{/if}
<ToastStack />
