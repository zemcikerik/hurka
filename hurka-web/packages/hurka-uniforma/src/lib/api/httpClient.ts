import { authorizationHeader, type AuthConfig } from '../connection/auth';
import { errorMessage } from '../util/errorMessage';
import { ApiError } from './apiError';
import { startDeadline, type Deadline } from './deadline';
import { errorFromResponse } from './errorResponse';

export interface RequestOptions {
  signal?: AbortSignal;
}

export interface SubmitOptions extends RequestOptions {
  idempotencyKey?: string;
}

export interface HttpClientOptions {
  baseUrl: string;
  auth: AuthConfig;
  credentials?: RequestCredentials;
  fetch?: typeof fetch;
  timeoutMs?: number;
}

export interface HttpRequest extends SubmitOptions {
  method: 'GET' | 'POST' | 'DELETE';
  path: string;
  body?: string | Uint8Array<ArrayBuffer>;
  contentType?: string;
  accept?: string;
}

interface JsonResponse {
  data: unknown;
  response: Response;
}

const DEFAULT_TIMEOUT_MS = 15_000;
const MIN_UPLOAD_BYTES_PER_MS = 125;

function uploadTimeMs(body: HttpRequest['body']): number {
  const size = typeof body === 'string' ? body.length : (body?.byteLength ?? 0);
  return Math.ceil(size / MIN_UPLOAD_BYTES_PER_MS);
}

export class HttpClient {
  readonly #fetch: typeof fetch;
  readonly #timeoutMs: number;
  readonly #baseUrl: string;
  readonly #authorization: string | undefined;
  readonly #credentials: RequestCredentials;

  constructor(options: HttpClientOptions) {
    this.#fetch = options.fetch ?? globalThis.fetch.bind(globalThis);
    this.#timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.#baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.#authorization = authorizationHeader(options.auth);
    this.#credentials = options.credentials ?? 'omit';
  }

  async exchange<T>(
    request: HttpRequest,
    limitMs: number,
    read: (response: Response, deadline: Deadline) => Promise<T>,
  ): Promise<T> {
    const deadline = startDeadline(limitMs, request.signal);
    try {
      const response = await this.#send(request, limitMs, deadline);
      if (!response.ok) {
        throw await errorFromResponse(response);
      }
      return await read(response, deadline);
    } finally {
      deadline.clear();
    }
  }

  requestJson(request: HttpRequest): Promise<JsonResponse> {
    const limitMs = this.#timeoutMs + uploadTimeMs(request.body);
    return this.exchange(request, limitMs, async (response, deadline) => {
      try {
        const data: unknown = await response.json();
        return { data, response };
      } catch {
        throw (
          deadline.interruption('The response took too long.') ??
          new ApiError('invalid_response', 'The server did not return JSON.', {
            status: response.status,
          })
        );
      }
    });
  }

  async #send(request: HttpRequest, limitMs: number, deadline: Deadline): Promise<Response> {
    const { method, path, body } = request;
    try {
      return await this.#fetch(`${this.#baseUrl}${path}`, {
        method,
        headers: this.#headers(request),
        body: body ?? null,
        signal: deadline.signal,
        cache: 'no-store',
        credentials: this.#credentials,
      });
    } catch (err) {
      throw (
        deadline.interruption(`No response within ${Math.round(limitMs / 1000)} s.`) ??
        new ApiError('network', errorMessage(err) || 'Network request failed.')
      );
    }
  }

  #headers({ accept, contentType, idempotencyKey }: HttpRequest): Record<string, string> {
    const headers: Record<string, string> = { Accept: accept ?? 'application/json' };
    if (this.#authorization !== undefined) {
      headers.Authorization = this.#authorization;
    }
    if (contentType) {
      headers['Content-Type'] = contentType;
    }
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }
    return headers;
  }
}
