<script lang="ts">
  import Segmented from 'hurka-uniforma/components/fields/Segmented';
  import TextField from 'hurka-uniforma/components/fields/TextField';
  import { isIpv4Address } from '../../lib/config/accessFormat';
  import { LIMITS } from '../../lib/config/config';
  import {
    DEFAULT_NETWORK_PORT,
    type Device,
    isNetworkPort,
    networkDevice,
    parseDevice,
    SIMULATED_DEVICE,
    usbDevice,
  } from '../../lib/config/device';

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
    { value: 'tcp', label: 'Network' },
    { value: 'capture', label: 'Simulated' },
  ] as const;

  const UNKNOWN = { value: 'unknown', label: 'Unknown', disabled: true } as const;

  const device = $derived(parseDevice(value));
  const addressErrors = $derived.by(() => {
    if (device.type !== 'tcp' || error === undefined) {
      return {};
    }
    const host = isIpv4Address(device.host)
      ? undefined
      : 'Enter an IPv4 address, such as 192.168.1.50.';
    const port = isNetworkPort(device.port)
      ? undefined
      : `Enter a whole number from ${LIMITS.port.min} to ${LIMITS.port.max}.`;
    return host || port ? { host, port } : { host: error };
  });

  const changeType = (next: Device['type']) => {
    if (next === 'capture') {
      onChange(SIMULATED_DEVICE);
    } else if (next === 'usblp') {
      onChange(value.startsWith('/') ? usbDevice(value) : unusedUsbDevice);
    } else if (next === 'tcp') {
      onChange(networkDevice({ host: '', port: DEFAULT_NETWORK_PORT }));
    }
  };
</script>

<div class="row row-cols-sm-2 g-3">
  <div>
    <Segmented
      label="Device"
      options={device.type === 'unknown' ? [...TYPES, UNKNOWN] : TYPES}
      bind:value={() => device.type, changeType}
    />
    {#if device.type === 'unknown'}
      <div class="invalid-feedback d-block">{error}</div>
    {/if}
  </div>
  {#if device.type === 'usblp'}
    <TextField
      label="Device path"
      help="As seen by Tlačič"
      suggestions={USB_PATHS}
      value={device.path}
      {error}
      onChange={(next) => onChange(usbDevice(next))}
    />
  {:else if device.type === 'tcp'}
    <div>
      <div class="row g-3">
        <div class="col-8">
          <TextField
            label="IP address"
            value={device.host}
            error={addressErrors.host}
            onChange={(host) => onChange(networkDevice({ ...device, host: host.trim() }))}
          />
        </div>
        <div class="col-4">
          <TextField
            label="Port"
            numeric
            value={device.port}
            error={addressErrors.port}
            onChange={(port) => onChange(networkDevice({ ...device, port: port.trim() }))}
          />
        </div>
      </div>
    </div>
  {/if}
</div>
