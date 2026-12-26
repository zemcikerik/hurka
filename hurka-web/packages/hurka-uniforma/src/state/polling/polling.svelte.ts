import { isPageVisible } from './pageVisible';
import { Poller, type Fetcher } from './poller';

interface PollResult<T> {
  fetcher: Fetcher<T>;
  data: T | null;
  error: unknown;
}

export class Polling<T> {
  readonly #getFetcher: () => Fetcher<T>;
  readonly #fetcher = $derived.by(() => this.#getFetcher());
  #result = $state.raw<PollResult<T> | null>(null);
  readonly #current = $derived(this.#result?.fetcher === this.#fetcher ? this.#result : null);
  #poller: Poller<T> | null = null;

  readonly data = $derived(this.#current?.data ?? null);
  readonly error = $derived(this.#current?.error ?? null);
  readonly loading = $derived(this.#current === null);

  constructor(getFetcher: () => Fetcher<T>, getIntervalMs: () => number) {
    this.#getFetcher = getFetcher;
    $effect(() => {
      if (!isPageVisible()) {
        return;
      }
      const poller = this.#startPolling(this.#fetcher, getIntervalMs());
      this.#poller = poller;
      return () => {
        this.#poller = null;
        poller.stop();
      };
    });
  }

  refresh(): void {
    this.#poller?.refresh();
  }

  invalidate(): void {
    this.#poller?.invalidate();
  }

  #startPolling(fetcher: Fetcher<T>, intervalMs: number): Poller<T> {
    return new Poller(fetcher, intervalMs, {
      onData: (data) => {
        this.#result = { fetcher, data, error: null };
      },
      onError: (error) => {
        this.#result = { fetcher, data: this.data, error };
      },
    });
  }
}
