import { fingerprint } from './fingerprint';
import type { PreparedPrint } from './preparedPrint';

function randomKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

interface Attempt {
  key: string;
  keep: () => void;
  settle: () => void;
}

export function createRetryKeys(): (print: PreparedPrint) => Attempt {
  const unconfirmed = new Map<string, string>();
  return (print) => {
    const id = fingerprint(print);
    const key = unconfirmed.get(id) ?? randomKey();
    return {
      key,
      keep: () => void unconfirmed.set(id, key),
      settle: () => void unconfirmed.delete(id),
    };
  };
}
