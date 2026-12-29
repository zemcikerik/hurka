<script lang="ts">
  import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
  import type { TextChange } from '../../lib/yaml/yamlEdit';
  import { parseConfig } from '../../lib/config/configFile';
  import ConfigBar from './ConfigBar.svelte';
  import ConfigChanges from './ConfigChanges.svelte';
  import ConfigFields from './ConfigFields.svelte';
  import ConfigProblems from './ConfigProblems.svelte';

  interface Props {
    name: string;
    text: string;
    original: string;
    running: Printer[] | null;
    targetId: string | null;
    onEdit: (change: TextChange) => void;
    onClose: () => void;
  }

  let { name, text, original, running, targetId, onEdit, onClose }: Props = $props();
  const editorId = $props.id();

  const CONTEXT_LINES = 2;

  let editor: HTMLTextAreaElement;
  const { problems, warnings, form, config } = $derived(parseConfig(text));

  let formRevision = $state(0);
  const replaceYaml = (change: TextChange) => {
    formRevision++;
    onEdit(change);
  };

  const showLine = (line: number) => {
    const lines = editor.value.split('\n');
    const start = lines.slice(0, line - 1).reduce((sum, l) => sum + l.length + 1, 0);
    editor.focus();
    editor.setSelectionRange(start, start + (lines[line - 1]?.length ?? 0));
    editor.scrollTop = ((line - 1 - CONTEXT_LINES) / lines.length) * editor.scrollHeight;
  };
</script>

<ConfigBar {name} {text} {original} onEdit={replaceYaml} {onClose} />
<div class="sp-config">
  <div>
    {#if form}
      {#key formRevision}
        <ConfigFields {form} {problems} {warnings} {running} {targetId} {onEdit} />
      {/key}
    {:else}
      <p class="hk-panel mb-0">The fields return once the text is valid YAML again.</p>
    {/if}
  </div>
  <div class="sp-config-side">
    <ConfigProblems {problems} {warnings} onShowLine={showLine} />
    <div>
      <label class="form-label" for={editorId}>YAML</label>
      <textarea
        id={editorId}
        class="form-control font-monospace"
        rows="18"
        spellcheck="false"
        autocapitalize="off"
        wrap="off"
        bind:this={editor}
        bind:value={() => text, (value) => replaceYaml(() => value)}
      ></textarea>
    </div>
    {#if config}
      <ConfigChanges planned={config.printers} {running} />
    {/if}
  </div>
</div>
