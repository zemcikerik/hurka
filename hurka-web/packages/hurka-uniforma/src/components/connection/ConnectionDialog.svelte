<script lang="ts">
  import Modal from 'bootstrap/js/dist/modal';
  import type { Attachment } from 'svelte/attachments';
  import { on } from 'svelte/events';
  import ConnectionForm from './ConnectionForm.svelte';

  interface Props {
    onClosed: () => void;
  }

  let { onClosed }: Props = $props();
  let modal: Modal | undefined;

  const show: Attachment<HTMLElement> = (element) => {
    modal = new Modal(element);
    modal.show();
    return on(element, 'hidden.bs.modal', () => {
      modal?.dispose();
      onClosed();
    });
  };
</script>

<div class="modal fade" tabindex="-1" {@attach show}>
  <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
    <ConnectionForm onClose={() => modal?.hide()} />
  </div>
</div>
