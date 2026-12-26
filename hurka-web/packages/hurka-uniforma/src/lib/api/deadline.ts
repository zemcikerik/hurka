import { ApiError } from './apiError';

export function startDeadline(timeoutMs: number, callerSignal?: AbortSignal) {
  const controller = new AbortController();
  let timedOut = false;
  const start = () =>
    setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
  let timer = start();
  const onCallerAbort = () => controller.abort();
  if (callerSignal?.aborted) {
    controller.abort();
  }
  callerSignal?.addEventListener('abort', onCallerAbort, { once: true });

  return {
    signal: controller.signal,
    interruption: (timeoutMessage: string): ApiError | null => {
      if (timedOut) {
        return new ApiError('timeout', timeoutMessage);
      }
      if (controller.signal.aborted) {
        return new ApiError('aborted', 'Request cancelled.');
      }
      return null;
    },
    restart: () => {
      clearTimeout(timer);
      timer = start();
    },
    clear: () => {
      clearTimeout(timer);
      callerSignal?.removeEventListener('abort', onCallerAbort);
    },
  };
}

export type Deadline = ReturnType<typeof startDeadline>;
