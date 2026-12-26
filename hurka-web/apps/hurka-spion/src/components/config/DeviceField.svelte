<script lang="ts">
  import Segmented from 'hurka-uniforma/components/fields/Segmented';
  import TextField from 'hurka-uniforma/components/fields/TextField';
  import { SIMULATED_DEVICE, usbDevice, usbPath } from '../../lib/config/device';

  interface Props {
    value: string;
    error: string | undefined;
    unusedUsbDevice: string;
    onChange: (value: string) => void;
  }

  let { value, error, unusedUsbDevice, onChange }: Props = $props();

  const USB_PATHS = ['/dev/usb/lp0', '/dev/usb/lp1', '/dev/usb/lp2'];

  const TYPES = [
    { value: 'usblp', label: 'USB' },
    { value: 'capture', label: 'Simulated' },
  ] as const;

  const UNKNOWN = { value: 'unknown', label: 'Unknown', disabled: true } as const;

  type DeviceType = (typeof TYPES)[number]['value'] | typeof UNKNOWN.value;

  const path = $derived(usbPath(value));
  const type: DeviceType = $derived.by(() => {
    if (path !== null) {
      return 'usblp';
    }
    return value === SIMULATED_DEVICE ? 'capture' : 'unknown';
  });

  const changeType = (next: DeviceType) => {
    if (next === 'capture') {
      onChange(SIMULATED_DEVICE);
    } else if (next === 'usblp') {
      onChange(value.startsWith('/') ? usbDevice(value) : unusedUsbDevice);
    }
  };
</script>

<div class="row row-cols-sm-2 g-3">
  <div>
    <Segmented
      label="Device"
      options={type === 'unknown' ? [...TYPES, UNKNOWN] : TYPES}
      bind:value={() => type, changeType}
    />
    {#if type === 'unknown'}
      <div class="invalid-feedback d-block">{error}</div>
    {/if}
  </div>
  {#if path !== null}
    <TextField
      label="Device path"
      help="As seen by Tlačič"
      suggestions={USB_PATHS}
      value={path}
      {error}
      onChange={(next) => onChange(usbDevice(next))}
    />
  {/if}
</div>
