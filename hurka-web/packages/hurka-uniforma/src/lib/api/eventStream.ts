import { createParser } from 'eventsource-parser';
import { errorMessage } from '../util/errorMessage';
import { ApiError } from './apiError';
import type { Deadline } from './deadline';
import { unexpectedResponse } from './errorResponse';

export const EVENT_STREAM_TYPE = 'text/event-stream';

export async function readEvents(
  response: Response,
  deadline: Deadline,
  onEvent: (name: string) => void,
): Promise<void> {
  if (!response.body || !response.headers.get('Content-Type')?.startsWith(EVENT_STREAM_TYPE)) {
    throw unexpectedResponse('event stream');
  }
  const parser = createParser({
    onEvent: ({ event }) => {
      if (event) {
        onEvent(event);
      }
    },
  });
  const decoder = new TextDecoder();
  const reader = response.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        return;
      }
      deadline.restart();
      parser.feed(decoder.decode(value, { stream: true }));
    }
  } catch (err) {
    throw (
      deadline.interruption('The event stream went silent.') ??
      new ApiError('network', errorMessage(err) || 'The event stream broke off.')
    );
  }
}
