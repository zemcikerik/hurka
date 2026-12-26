<script lang="ts">
  import Facts from 'hurka-uniforma/components/layout/Facts';
  import type { Job } from 'hurka-uniforma/lib/spooler/job';
  import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
  import { DOTS_PER_MM } from 'hurka-uniforma/lib/spooler/resolution';
  import { formatTime, plural } from 'hurka-uniforma/lib/util/format';
  import { SIMULATED_DEVICE, usbPath } from '../../lib/config/device';

  interface Props {
    printer: Printer;
    last: Job | undefined;
  }

  let { printer, last }: Props = $props();

  const describeDevice = (device: string) => {
    if (device === SIMULATED_DEVICE) {
      return 'Simulated';
    }
    const path = usbPath(device);
    return path === null ? device : `USB, ${path}`;
  };
</script>

<Facts
  class="row row-cols-2 row-cols-md-3 g-3"
  facts={[
    { term: 'Device', value: describeDevice(printer.device) },
    {
      term: 'Print width',
      value: `${printer.characters_per_line} columns, ${printer.dots_per_line} dots (${Math.round(printer.dots_per_line / DOTS_PER_MM)} mm)`,
    },
    { term: 'Feed after text', value: plural(printer.feed_lines, 'line', 'lines') },
    { term: 'Reset before text', value: printer.initialize ? 'Yes' : 'No' },
    { term: 'Cash drawer', value: printer.cash_drawer ? 'Connected' : 'None' },
    {
      term: 'Last job',
      value: last
        ? `#${last.id} ${last.status}, sent ${formatTime(last.created_at)}`
        : 'None recently',
    },
  ]}
/>
