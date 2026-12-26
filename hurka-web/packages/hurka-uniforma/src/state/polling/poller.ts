export type Fetcher<T> = (options: { signal: AbortSignal }) => Promise<T>;

interface PollHandlers<T> {
  onData: (data: T) => void;
  onError: (error: unknown) => void;
}

const SETTLE_MS = 100;

export class Poller<T> {
  readonly #fetcher: Fetcher<T>;
  readonly #intervalMs: number;
  readonly #handlers: PollHandlers<T>;
  #controller = new AbortController();
  #timer: number | undefined;
  #fetching = false;
  #stale = false;

  constructor(fetcher: Fetcher<T>, intervalMs: number, handlers: PollHandlers<T>) {
    this.#fetcher = fetcher;
    this.#intervalMs = intervalMs;
    this.#handlers = handlers;
    void this.#poll();
  }

  stop(): void {
    window.clearTimeout(this.#timer);
    this.#controller.abort();
  }

  refresh(): void {
    this.stop();
    this.#controller = new AbortController();
    void this.#poll();
  }

  invalidate(): void {
    if (this.#stale) {
      return;
    }
    this.#stale = true;
    if (!this.#fetching) {
      this.#schedule();
    }
  }

  #schedule(): void {
    window.clearTimeout(this.#timer);
    const delay = this.#stale ? SETTLE_MS : this.#intervalMs;
    this.#timer = window.setTimeout(() => void this.#poll(), delay);
  }

  async #poll(): Promise<void> {
    const { signal } = this.#controller;
    this.#fetching = true;
    this.#stale = false;
    try {
      const data = await this.#fetcher({ signal });
      if (signal.aborted) {
        return;
      }
      this.#handlers.onData(data);
    } catch (error) {
      if (signal.aborted) {
        return;
      }
      this.#handlers.onError(error);
    }
    this.#fetching = false;
    this.#schedule();
  }
}
