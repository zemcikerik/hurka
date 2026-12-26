import * as v from 'valibot';
import { ApiError, type ApiErrorKind } from './apiError';

export function parseRetryAfter(value: string | null, now = Date.now()): number | null {
  if (value === null || value.trim() === '') {
    return null;
  }
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed);
  }
  const date = Date.parse(trimmed);
  if (Number.isNaN(date)) {
    return null;
  }
  return Math.max(0, Math.ceil((date - now) / 1000));
}

const ErrorBody = v.object({ error: v.string() });

const KIND_BY_STATUS: Record<number, ApiErrorKind> = {
  400: 'bad_request',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
  413: 'too_large',
  415: 'unsupported',
  429: 'queue_full',
  502: 'bad_gateway',
  503: 'busy',
  504: 'bad_gateway',
};

export async function errorFromResponse(response: Response): Promise<ApiError> {
  let serverMessage: string | null = null;
  try {
    const body: unknown = await response.json();
    if (v.is(ErrorBody, body)) {
      serverMessage = body.error;
    }
  } catch {
    // Not JSON (for example an HTML error page from another proxy).
  }
  const kind =
    KIND_BY_STATUS[response.status] ?? (response.status >= 500 ? 'server' : 'bad_request');
  const retryAfter = parseRetryAfter(response.headers.get('Retry-After'));
  const message = serverMessage ?? `HTTP ${response.status} ${response.statusText}`.trim();
  return new ApiError(kind, message, { status: response.status, retryAfter, serverMessage });
}

export function unexpectedResponse(what: string): ApiError {
  return new ApiError('invalid_response', `Unexpected ${what} from the server.`);
}
