<script lang="ts">
  import { getNotifications } from 'hurka-uniforma/state/notifications';
  import type { TextChange } from '../../lib/config/configEdit';
  import { saveTextFile } from '../../lib/saveTextFile';

  interface Props {
    name: string;
    text: string;
    original: string;
    onEdit: (change: TextChange) => void;
    onClose: () => void;
  }

  let { name, text, original, onEdit, onClose }: Props = $props();

  const notifications = getNotifications();
  const edited = $derived(text !== original);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      notifications.notify('success', 'Configuration copied');
    } catch {
      notifications.notify(
        'danger',
        'Could not copy',
        'Select the text in the YAML editor and copy it there.',
      );
    }
  };
  const close = () => {
    if (!edited || window.confirm(`Close ${name} and discard your changes?`)) {
      onClose();
    }
  };
  const revert = () => {
    if (window.confirm(`Discard your changes to ${name}?`)) {
      onEdit(() => original);
    }
  };
</script>

<div class="d-flex flex-wrap align-items-center gap-2 column-gap-3">
  <h2 class="m-0 text-break">{name}</h2>
  <span class="text-body-secondary">{edited ? 'Edited' : 'No changes yet'}</span>
  <div class="d-flex flex-wrap justify-content-end gap-2 ms-auto">
    <button type="button" class="btn btn-sm btn-link" onclick={close}>Close file</button>
    <button
      type="button"
      class="btn btn-sm btn-outline-secondary"
      disabled={!edited}
      onclick={revert}
    >
      Revert
    </button>
    <button type="button" class="btn btn-sm btn-outline-secondary" onclick={copy}>Copy</button>
    <button type="button" class="btn btn-sm btn-primary" onclick={() => saveTextFile(name, text)}>
      Download
    </button>
  </div>
</div>
