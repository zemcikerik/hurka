import { isUnauthorized } from '../api/apiError';
import type { Printer } from '../spooler/printer';
import { plural } from '../util/format';

type ConnectionState = 'connecting' | 'online' | 'partial' | 'auth' | 'offline';

export interface ConnectionStatus {
  state: ConnectionState;
  label: string;
}

export function connectionStatus(printers: Printer[] | null, error: unknown): ConnectionStatus {
  if (isUnauthorized(error)) {
    return { state: 'auth', label: 'Sign-in needed' };
  }
  if (error) {
    return { state: 'offline', label: 'Not connected' };
  }
  if (!printers) {
    return { state: 'connecting', label: 'Connecting…' };
  }
  const online = printers.filter((p) => p.status !== 'offline').length;
  const all = plural(printers.length, 'printer', 'printers');
  return {
    state: online === printers.length ? 'online' : 'partial',
    label: online === printers.length ? `${all} online` : `${online} of ${all} online`,
  };
}
