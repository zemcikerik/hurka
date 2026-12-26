import { mount, type Component } from 'svelte';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/archivo/wdth-italic.css';
import '@fontsource/gajraj-one/latin.css';
import '@fontsource/gajraj-one/latin-ext.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/700.css';
import { setAppName } from './lib/prefs/storageKey';
import { applyTheme, readTheme } from './lib/prefs/theme';
import Root from './Root.svelte';

export function mountApp(name: string, App: Component): void {
  setAppName(name);
  applyTheme(readTheme());

  const target = document.getElementById('root');
  if (!target) {
    throw new Error('Missing #root element');
  }

  mount(Root, { target, props: { App } });
}
