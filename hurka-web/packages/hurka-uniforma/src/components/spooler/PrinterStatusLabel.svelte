<script lang="ts">
  import type { Printer } from '../../lib/spooler/printer';
  import { printerStatusLabel, type StatusLabel } from '../../lib/spooler/printerStatus';

  interface Props {
    printer: Pick<Printer, 'status' | 'paused'>;
    outdated?: boolean;
  }

  let { printer, outdated = false }: Props = $props();

  const UNKNOWN: StatusLabel = { label: 'Unknown', tone: 'secondary' };

  const { label, tone } = $derived(outdated ? UNKNOWN : printerStatusLabel(printer));
  const active = $derived(!outdated && printer.status === 'printing');
</script>

<span class="small fw-bold text-{tone}-emphasis">
  <span class={['hk-dot', active && 'is-active']}></span>{label}
</span>
