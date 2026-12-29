import * as v from 'valibot';
import { JobSchema, type Job } from '../spooler/job';
import { PrinterSchema, type Printer } from '../spooler/printer';
import { unexpectedResponse } from './errorResponse';
import { EVENT_STREAM_TYPE, readEvents } from './eventStream';
import {
  HttpClient,
  type HttpClientOptions,
  type HttpRequest,
  type RequestOptions,
  type SubmitOptions,
} from './httpClient';

export interface TextContent {
  text: string;
  code_page?: string;
}

interface SubmittedJob extends Job {
  replayed: boolean;
}

export interface ApiClient {
  listPrinters: (options?: RequestOptions) => Promise<Printer[]>;
  listJobs: (options?: RequestOptions) => Promise<Job[]>;
  getJob: (id: string, options?: RequestOptions) => Promise<Job>;
  cancelJob: (id: string, options?: RequestOptions) => Promise<Job>;
  setPaused: (printer: string, paused: boolean, options?: RequestOptions) => Promise<Printer>;
  submitText: (
    printer: string,
    content: TextContent,
    options?: SubmitOptions,
  ) => Promise<SubmittedJob>;
  submitRaw: (
    printer: string,
    bytes: Uint8Array<ArrayBuffer>,
    options?: SubmitOptions,
  ) => Promise<SubmittedJob>;
  feed: (printer: string, options?: SubmitOptions) => Promise<SubmittedJob>;
  openDrawer: (printer: string, options?: SubmitOptions) => Promise<SubmittedJob>;
  watchEvents: (onEvent: (name: string) => void, options?: RequestOptions) => Promise<void>;
}

const EVENTS_IDLE_MS = 40_000;

const JSON_TYPE = 'application/json';
const EMPTY_JSON = { body: '{}', contentType: JSON_TYPE };

const jobPath = (id: string) => `/api/jobs/${encodeURIComponent(id)}`;
const printerPath = (id: string) => `/api/printers/${encodeURIComponent(id)}`;

function parse<T extends v.GenericSchema>(
  schema: T,
  data: unknown,
  what: string,
): v.InferOutput<T> {
  const result = v.safeParse(schema, data);
  if (!result.success) {
    throw unexpectedResponse(what);
  }
  return result.output;
}

const parseJob = (data: unknown) => parse(JobSchema, data, 'job');

export function createApiClient(options: HttpClientOptions): ApiClient {
  const http = new HttpClient(options);

  async function submit(
    printer: string,
    endpoint: 'jobs' | 'control/feed' | 'control/drawer',
    init: Omit<HttpRequest, 'method' | 'path'>,
  ): Promise<SubmittedJob> {
    const path = `${printerPath(printer)}/${endpoint}`;
    const { data, response } = await http.requestJson({ ...init, method: 'POST', path });
    return {
      ...parseJob(data),
      replayed: response.headers.get('Idempotent-Replayed') === 'true',
    };
  }
  return {
    async listPrinters(options) {
      const { data } = await http.requestJson({ ...options, method: 'GET', path: '/api/printers' });
      return parse(v.array(PrinterSchema), data, 'printer list');
    },
    async listJobs(options) {
      const { data } = await http.requestJson({ ...options, method: 'GET', path: '/api/jobs' });
      return parse(v.array(JobSchema), data, 'job list');
    },
    async getJob(id, options) {
      const { data } = await http.requestJson({ ...options, method: 'GET', path: jobPath(id) });
      return parseJob(data);
    },
    async cancelJob(id, options) {
      const { data } = await http.requestJson({ ...options, method: 'DELETE', path: jobPath(id) });
      return parseJob(data);
    },
    async setPaused(printer, paused, options) {
      const path = `${printerPath(printer)}/control/${paused ? 'pause' : 'resume'}`;
      const { data } = await http.requestJson({ ...options, ...EMPTY_JSON, method: 'POST', path });
      return parse(PrinterSchema, data, 'printer');
    },
    submitText(printer, content, options) {
      return submit(printer, 'jobs', {
        ...options,
        body: JSON.stringify(content),
        contentType: JSON_TYPE,
      });
    },
    submitRaw(printer, bytes, options) {
      return submit(printer, 'jobs', {
        ...options,
        body: bytes,
        contentType: 'application/octet-stream',
      });
    },
    feed(printer, options) {
      return submit(printer, 'control/feed', { ...options, ...EMPTY_JSON });
    },
    openDrawer(printer, options) {
      return submit(printer, 'control/drawer', { ...options, ...EMPTY_JSON });
    },
    watchEvents(onEvent, options) {
      return http.exchange(
        { ...options, method: 'GET', path: '/api/events', accept: EVENT_STREAM_TYPE },
        EVENTS_IDLE_MS,
        (response, deadline) => readEvents(response, deadline, onEvent),
      );
    },
  };
}
