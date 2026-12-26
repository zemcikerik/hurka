import { createSubscriber } from 'svelte/reactivity';
import { on } from 'svelte/events';

const subscribe = createSubscriber((update) => on(document, 'visibilitychange', update));

export function isPageVisible(): boolean {
  subscribe();
  return !document.hidden;
}
