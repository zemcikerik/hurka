function randomKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

interface Attempt {
  key: string;
  keep: () => void;
  settle: () => void;
}

export function createRetryKeys(): (request: string) => Attempt {
  const unconfirmed = new Map<string, string>();
  return (request) => {
    const key = unconfirmed.get(request) ?? randomKey();
    return {
      key,
      keep: () => void unconfirmed.set(request, key),
      settle: () => {
        if (unconfirmed.get(request) === key) {
          unconfirmed.delete(request);
        }
      },
    };
  };
}
