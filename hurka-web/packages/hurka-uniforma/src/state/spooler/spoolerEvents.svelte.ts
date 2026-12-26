import { ApiError } from '../../lib/api/apiError';
import { getConnection } from '../connection/connection.svelte';
import { isPageVisible } from '../polling/pageVisible';

const RECONNECT_S = 5;

export function followSpoolerEvents(
  onEvent: (name: string) => void,
  onLive: (live: boolean) => void,
): void {
  const connection = getConnection();

  $effect(() => {
    if (!isPageVisible()) {
      return;
    }
    const { api } = connection;
    const controller = new AbortController();
    const { signal } = controller;
    let timer: number | undefined;

    const watch = async () => {
      let delay = RECONNECT_S;
      try {
        await api.watchEvents(
          (name) => {
            if (signal.aborted) {
              return;
            }
            onLive(true);
            onEvent(name);
          },
          { signal },
        );
      } catch (error) {
        if (error instanceof ApiError) {
          delay = Math.max(delay, error.retryAfter ?? 0);
        }
      }
      if (signal.aborted) {
        return;
      }
      onLive(false);
      timer = window.setTimeout(() => void watch(), delay * 1000);
    };
    void watch();
    return () => {
      window.clearTimeout(timer);
      controller.abort();
      onLive(false);
    };
  });
}
