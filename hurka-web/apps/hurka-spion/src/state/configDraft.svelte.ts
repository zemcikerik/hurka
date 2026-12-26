import { readPref, writePref } from 'hurka-uniforma/lib/prefs/prefs';
import * as v from 'valibot';
import type { TextChange } from '../lib/config/configEdit';

const PREF = 'config';

const SavedFile = v.pipe(
  v.string(),
  v.parseJson(),
  v.object({ name: v.string(), original: v.string(), text: v.string() }),
);

type ConfigFile = v.InferOutput<typeof SavedFile>;

function readFile(): ConfigFile | null {
  const saved = v.safeParse(SavedFile, readPref(PREF));
  return saved.success ? saved.output : null;
}

export class ConfigDraft {
  #file = $state.raw(readFile());

  constructor() {
    $effect(() => writePref(PREF, JSON.stringify(this.#file)));
  }

  get file(): ConfigFile | null {
    return this.#file;
  }

  open(name: string, text: string): void {
    this.#file = { name, original: text, text };
  }

  edit(change: TextChange): void {
    if (this.#file) {
      this.#file = { ...this.#file, text: change(this.#file.text) };
    }
  }

  close(): void {
    this.#file = null;
  }
}
