export const SIMULATED_DEVICE = 'capture';
const USB_PREFIX = 'usblp:';

export const usbDevice = (path: string) => `${USB_PREFIX}${path}`;

export const usbPath = (device: string) =>
  device.startsWith(USB_PREFIX) ? device.slice(USB_PREFIX.length) : null;
