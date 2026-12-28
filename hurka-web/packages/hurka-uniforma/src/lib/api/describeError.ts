import type { ConnectionMode } from '../connection/connectionMode';
import { errorMessage } from '../util/errorMessage';
import { formatBytes } from '../util/format';
import { ApiError, isUnconfirmed } from './apiError';
import { MAX_JOB_BYTES, QUEUE_LIMIT } from './limits';

interface ErrorContext {
  crossOrigin?: boolean;
  pageOrigin?: string;
  mode?: ConnectionMode;
  printing?: boolean;
}

export interface ErrorDescription {
  title: string;
  detail: string;
}

export function describeError(error: unknown, context: ErrorContext = {}): ErrorDescription {
  const { title, detail } = describe(error, context);
  if (!context.printing || !isUnconfirmed(error)) {
    return { title, detail };
  }
  return {
    title,
    detail: `${detail} The job may have arrived all the same. Printing it again unchanged will not print it twice.`,
  };
}

function describe(error: unknown, context: ErrorContext): ErrorDescription {
  if (!(error instanceof ApiError)) {
    return { title: 'Something went wrong', detail: errorMessage(error) };
  }
  const pageOrigin = context.pageOrigin ?? 'this page’s origin';
  const retry =
    error.retryAfter !== null ? ` Try again in ${error.retryAfter} s.` : ' Try again shortly.';
  const preset = context.mode === 'login' || context.mode === 'fixed';
  switch (error.kind) {
    case 'unauthorized':
      if (context.mode === 'fixed' && error.serverMessage === null) {
        return {
          title: 'Login required',
          detail: 'Reload the page to log in again.',
        };
      }
      if (context.mode === 'fixed') {
        return {
          title: 'Login rejected',
          detail: 'Tlačič does not accept the login of this app.',
        };
      }
      return {
        title: 'Authentication required',
        detail:
          'The credentials were rejected, or none were sent. Check the authentication type, username and password or token in Connection settings.',
      };
    case 'forbidden':
      return {
        title: 'Access forbidden',
        detail: `${(error.serverMessage ?? 'Forbidden').replace(/\.?$/, '.')} The backend may not allow requests from ${pageOrigin}.`,
      };
    case 'not_found':
      return {
        title: context.printing ? 'Printer not found' : 'Not found',
        detail:
          error.serverMessage === 'Not Found' || error.serverMessage === null
            ? `No Húrka API at this address.${preset ? '' : ' Check the backend URL.'}`
            : `${error.serverMessage}.`,
      };
    case 'conflict':
      return {
        title: 'Not possible now',
        detail: error.message.replace(/\.?$/, '.'),
      };
    case 'too_large':
      return {
        title: 'Job too large',
        detail: `Tlačič accepts jobs up to ${formatBytes(MAX_JOB_BYTES)}. Shorten the content or lower the image height.`,
      };
    case 'unsupported':
      return { title: 'Unsupported request', detail: error.message };
    case 'queue_full':
      return {
        title: 'Printer queue full',
        detail: `The printer already has ${QUEUE_LIMIT} waiting jobs. Wait for it to catch up or cancel queued jobs.${error.retryAfter !== null ? retry : ''}`,
      };
    case 'busy':
      return { title: 'Tlačič busy', detail: `Its database is busy.${retry}` };
    case 'bad_gateway':
      return {
        title: 'Tlačič unreachable',
        detail: 'Tlačič is not answering. It may be down or restarting. Check that it is running.',
      };
    case 'bad_request':
      return { title: 'Request rejected', detail: error.message };
    case 'server':
      return { title: 'Server error', detail: error.message };
    case 'timeout':
      return {
        title: 'No response',
        detail: `${error.message} The server may be overloaded.`,
      };
    case 'aborted':
      return { title: 'Cancelled', detail: 'The request was cancelled.' };
    case 'invalid_response':
      return {
        title: 'Unexpected response',
        detail: `${error.message}${preset ? '' : ' Is the backend URL pointing at Húrka Tlačič?'}`,
      };
    case 'network':
      return {
        title: 'Cannot reach the backend',
        detail: context.crossOrigin
          ? 'Check the URL, that the server is running, and that it allows this page’s address.'
          : 'The request failed before any response arrived. Check that the server is running and your network connection works.',
      };
  }
}
