import { readPref, writePref } from 'hurka-uniforma/lib/prefs/prefs';

export function createDraftState<S extends { content: string }>(prefKey: string, initial: S): S {
  const state = $state({ ...initial, content: readPref(prefKey) ?? initial.content });
  let saved = state.content;

  $effect(() => {
    if (state.content === saved) {
      return;
    }
    saved = state.content;
    writePref(prefKey, saved);
  });

  return state;
}
