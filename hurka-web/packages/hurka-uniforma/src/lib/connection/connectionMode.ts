export type ConnectionMode = 'custom' | 'login' | 'fixed';

export interface ConnectionPreset {
  mode: ConnectionMode;
  target: string | null;
}

export function readConnectionPreset(page: Document): ConnectionPreset {
  const meta = page.querySelector<HTMLMetaElement>('meta[name="hurka-connection"]');
  const [mode, target] = (meta?.content ?? '').split(':');
  if (mode === 'fixed') {
    return { mode, target: null };
  }
  return mode === 'login' && target ? { mode, target } : { mode: 'custom', target: null };
}
