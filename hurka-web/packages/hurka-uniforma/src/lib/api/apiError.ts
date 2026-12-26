export type ApiErrorKind =
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'too_large'
  | 'unsupported'
  | 'queue_full'
  | 'busy'
  | 'bad_gateway'
  | 'bad_request'
  | 'server'
  | 'network'
  | 'timeout'
  | 'aborted'
  | 'invalid_response';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly retryAfter: number | null;
  readonly serverMessage: string | null;

  constructor(
    kind: ApiErrorKind,
    message: string,
    options: {
      status?: number | null;
      retryAfter?: number | null;
      serverMessage?: string | null;
    } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = options.status ?? null;
    this.retryAfter = options.retryAfter ?? null;
    this.serverMessage = options.serverMessage ?? null;
  }
}

const UNCONFIRMED_KINDS: readonly ApiErrorKind[] = [
  'bad_gateway',
  'server',
  'network',
  'timeout',
  'aborted',
  'invalid_response',
];

export function isUnconfirmed(error: unknown): boolean {
  return error instanceof ApiError && UNCONFIRMED_KINDS.includes(error.kind);
}

export function isUnauthorized(error: unknown): error is ApiError {
  return error instanceof ApiError && error.kind === 'unauthorized';
}
