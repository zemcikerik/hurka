type Task<T> = (signal: AbortSignal) => Promise<T>;

interface Outcome<T> {
  task: Task<T> | null;
  value: T | null;
  error: unknown;
}

export class AsyncTask<T> {
  readonly #getTask: () => Task<T> | null;
  readonly #task = $derived.by(() => this.#getTask());
  #last = $state.raw<Outcome<T>>({ task: null, value: null, error: null });
  readonly #settled = $derived(this.#last.task === this.#task);

  readonly value = $derived(this.#task && this.#last.value);
  readonly error = $derived(this.#task && this.#settled ? this.#last.error : null);
  readonly pending = $derived(this.#task !== null && !this.#settled);

  constructor(getTask: () => Task<T> | null, delay = 0) {
    this.#getTask = getTask;
    $effect(() => {
      const task = this.#task;
      if (!task) {
        return;
      }
      const controller = new AbortController();
      const timer = window.setTimeout(() => void this.#run(task, controller.signal), delay);
      return () => {
        controller.abort();
        window.clearTimeout(timer);
      };
    });
  }

  async #run(task: Task<T>, signal: AbortSignal): Promise<void> {
    try {
      const value = await task(signal);
      if (!signal.aborted) {
        this.#last = { task, value, error: null };
      }
    } catch (error) {
      if (!signal.aborted) {
        this.#last = { task, value: this.#last.value, error };
      }
    }
  }
}
