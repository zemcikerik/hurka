let appName: string | null = null;

export function setAppName(name: string): void {
  appName = name;
}

export function storageKey(key: string): string {
  if (appName === null) {
    throw new Error('setAppName must run before web storage is used');
  }
  return `${appName}.${key}`;
}
