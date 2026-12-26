import { readChoice } from './prefs';

const THEMES = ['light', 'dark', 'auto'] as const;

export type ThemePreference = (typeof THEMES)[number];

export const readTheme = () => readChoice('theme', THEMES, 'auto');

function resolveTheme(pref: ThemePreference): 'light' | 'dark' {
  if (pref !== 'auto') {
    return pref;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(pref: ThemePreference): void {
  document.documentElement.setAttribute('data-bs-theme', resolveTheme(pref));
}
