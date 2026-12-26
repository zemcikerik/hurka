import { effectiveUrl, isLoopbackHost } from './baseUrl';
import type { ConnectionSettings } from './settings';

export function insecureCredentialWarning(
  settings: Pick<ConnectionSettings, 'baseUrl' | 'auth'>,
  pageOrigin: string,
): string | null {
  if (settings.auth.type === 'none') {
    return null;
  }
  const target = effectiveUrl(settings.baseUrl, pageOrigin);
  if (!target || target.protocol !== 'http:' || isLoopbackHost(target.hostname)) {
    return null;
  }
  return `Credentials would be sent unencrypted over plain HTTP to ${target.host}. Anyone on the network can read them. Use HTTPS outside localhost.`;
}
