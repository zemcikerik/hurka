<script lang="ts">
  import SelectField from 'hurka-uniforma/components/fields/SelectField';
  import Switch from 'hurka-uniforma/components/fields/Switch';
  import type { Printer } from 'hurka-uniforma/lib/spooler/printer';
  import { plural } from 'hurka-uniforma/lib/util/format';
  import { DEFAULT_BAND_HEIGHT } from '../../lib/print/escpos';
  import type { PrintOptions } from '../../lib/print/printOptions';

  interface Props {
    options: PrintOptions;
    printer: Printer | null;
  }

  let { options = $bindable(), printer }: Props = $props();

  const MAX_EXTRA_FEED = 10;
  const EXTRA_FEEDS = Array.from({ length: MAX_EXTRA_FEED + 1 }, (_, n) => ({
    value: n,
    label: n === 0 ? 'None' : plural(n, 'line', 'lines'),
  }));

  const BAND_HEIGHTS = [24, 64, DEFAULT_BAND_HEIGHT, 255, 512].map((rows) => ({
    value: rows,
    label: `${rows} rows${rows === DEFAULT_BAND_HEIGHT ? ' (default)' : ''}`,
  }));

  const initializeLabel = $derived.by(() => {
    if (!printer) {
      return '…';
    }
    return printer.initialize ? 'on' : 'off';
  });
</script>

<details class="border-top pt-3">
  <summary class="fw-bold">Paper and finishing</summary>
  <div class="row row-cols-1 row-cols-sm-2 g-3 mt-1">
    <div>
      <SelectField
        label="Extra feed"
        help="Added to the printer’s own {printer ? printer.feed_lines : 'configured'} feed lines."
        options={EXTRA_FEEDS}
        bind:value={options.extraFeed}
      />
    </div>
    <div>
      <SelectField
        label="Reset printer first (ESC @)"
        help="Applies to image and raw jobs."
        options={[
          { value: 'printer', label: `Like Tlačič (${initializeLabel})` },
          { value: 'yes', label: 'Always' },
          { value: 'no', label: 'Never' },
        ]}
        bind:value={options.initialize}
      />
    </div>
    <div>
      <SelectField
        label="Raster band height"
        help="Lower it if a printer with a small buffer garbles images."
        options={BAND_HEIGHTS}
        bind:value={options.bandHeight}
      />
    </div>
    <div class="align-self-center">
      <Switch
        label="Cut after printing"
        help="Only for printers with a cutter."
        bind:checked={options.cut}
      />
    </div>
  </div>
</details>
