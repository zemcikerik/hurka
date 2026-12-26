import { storageKey } from './storageKey';
export function readPref(key: string): string | null {
  try {
    return window.localStorage.getItem(storageKey(key));
  } catch {
    return null;
  }
}

export function writePref(key: string, value: string): void {
  try {
    window.localStorage.setItem(storageKey(key), value);
  } catch {
    // Storage disabled or full: preferences then last for this page only.
  }
}

export function readChoice<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  const stored = readPref(key);
  return allowed.find((choice) => choice === stored) ?? fallback;
}
