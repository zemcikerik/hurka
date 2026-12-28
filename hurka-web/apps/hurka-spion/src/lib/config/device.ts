import { isIpv4Address } from './accessFormat';
import { LIMITS } from './config';

export const SIMULATED_DEVICE = 'capture';
const USB_PREFIX = 'usblp:';
const NETWORK_PREFIX = 'tcp:';

export const DEFAULT_NETWORK_PORT = '9100';

interface NetworkAddress {
  host: string;
  port: string;
}

export type Device =
  | { type: 'usblp'; path: string }
  | ({ type: 'tcp' } & NetworkAddress)
  | { type: 'capture' }
  | { type: 'unknown' };

export const usbDevice = (path: string) => `${USB_PREFIX}${path}`;

export const networkDevice = ({ host, port }: NetworkAddress) => `${NETWORK_PREFIX}${host}:${port}`;

export function parseDevice(text: string): Device {
  if (text === SIMULATED_DEVICE) {
    return { type: 'capture' };
  }
  if (text.startsWith(USB_PREFIX)) {
    return { type: 'usblp', path: text.slice(USB_PREFIX.length) };
  }
  if (text.startsWith(NETWORK_PREFIX)) {
    const address = text.slice(NETWORK_PREFIX.length);
    const colon = address.lastIndexOf(':');
    return colon === -1
      ? { type: 'tcp', host: address, port: '' }
      : { type: 'tcp', host: address.slice(0, colon), port: address.slice(colon + 1) };
  }
  return { type: 'unknown' };
}

export const isNetworkPort = (text: string) =>
  /^[1-9]\d{0,4}$/.test(text) && Number(text) <= LIMITS.port.max;

export function isDevice(text: string): boolean {
  const device = parseDevice(text);
  switch (device.type) {
    case 'usblp':
      return /^\/dev\/[!-~]+$/.test(device.path);
    case 'tcp':
      return isIpv4Address(device.host) && isNetworkPort(device.port);
    case 'capture':
      return true;
    case 'unknown':
      return false;
  }
}
