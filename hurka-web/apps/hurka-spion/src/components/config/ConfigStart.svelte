<script lang="ts">
  import FileDrop from 'hurka-uniforma/components/fields/FileDrop';
  import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
  import { errorMessage } from 'hurka-uniforma/lib/util/errorMessage';
  import { formatBytes } from 'hurka-uniforma/lib/util/format';
  import { getNotifications } from 'hurka-uniforma/state/notifications';
  import { EXAMPLE_CONFIG, newConfig } from '../../lib/config/newConfig';

  interface Props {
    running: Printer[] | null;
    onOpen: (name: string, text: string) => void;
  }

  let { running, onOpen }: Props = $props();

  const FILE_NAME = 'printers.yaml';
  const MAX_FILE_BYTES = 256 * 1024;

  const notifications = getNotifications();

  const openFile = async (file: File) => {
    if (file.size > MAX_FILE_BYTES) {
      notifications.notify(
        'danger',
        'Not a Tlačič configuration',
        `${file.name} has ${formatBytes(file.size)}. Choose a YAML file up to ${formatBytes(MAX_FILE_BYTES)}.`,
      );
      return;
    }
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      onOpen(file.name, text);
    } catch (err) {
      notifications.notify(
        'danger',
        `Could not read ${file.name}`,
        `It must be UTF-8 text. ${errorMessage(err)}`,
      );
    }
  };
</script>

<section class="col-lg-7 vstack gap-3">
  <h2 class="m-0">Open your configuration</h2>
  <p class="m-0">
    Tlačič reads its YAML file once, at startup, and does not hand it out. Open your copy here,
    change it, and save it back. The file stays in this browser.
  </p>
  <FileDrop
    accept=".yaml,.yml,application/yaml,text/yaml"
    title="Choose a YAML file"
    hint="or drop it here, for example printers.yaml"
    pick={(files) => files?.[0] ?? null}
    onFile={openFile}
  />
  <p class="m-0">No file at hand?</p>
  <div class="d-flex flex-wrap gap-2">
    {#if running && running.length > 0}
      <button
        type="button"
        class="btn btn-outline-secondary"
        onclick={() => onOpen(FILE_NAME, newConfig(running))}
      >
        Start from the running printers
      </button>
    {/if}
    <button
      type="button"
      class="btn btn-outline-secondary"
      onclick={() => onOpen(FILE_NAME, EXAMPLE_CONFIG)}
    >
      Start from an example
    </button>
  </div>
</section>
