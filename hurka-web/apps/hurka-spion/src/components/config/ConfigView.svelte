<script lang="ts">
  import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
  import type { ConfigDraft } from '../../state/configDraft.svelte';
  import ConfigEditor from './ConfigEditor.svelte';
  import ConfigStart from './ConfigStart.svelte';

  interface Props {
    config: ConfigDraft;
    running: Printer[] | null;
    targetId: string | null;
  }

  let { config, running, targetId }: Props = $props();
</script>

{#if config.file}
  <ConfigEditor
    {...config.file}
    {running}
    {targetId}
    onEdit={(change) => config.edit(change)}
    onClose={() => config.close()}
  />
{:else}
  <ConfigStart {running} onOpen={(name, text) => config.open(name, text)} />
{/if}
