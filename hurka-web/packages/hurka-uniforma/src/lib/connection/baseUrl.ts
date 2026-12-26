export type UrlCheck = { ok: true; value: string } | { ok: false; error: string };

export function validateBaseUrl(input: string): UrlCheck {
  const raw = input.trim();
  if (raw === '') {
    return { ok: true, value: '' };
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return {
      ok: false,
      error: 'Enter a full URL such as http://127.0.0.1:8088, or leave it empty.',
    };
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, error: 'Only http:// and https:// URLs are supported.' };
  }
  if (url.username !== '' || url.password !== '') {
    return {
      ok: false,
      error: 'Do not put credentials in the URL. Use the authentication fields.',
    };
  }
  if (url.search !== '' || url.hash !== '') {
    return { ok: false, error: 'Remove the query string or fragment from the URL.' };
  }
  const path = url.pathname.replace(/\/+$/, '').replace(/\/api$/, '');
  return { ok: true, value: url.origin + path };
}

export function isLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost')) {
    return true;
  }
  if (host === '::1') {
    return true;
  }
  return /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host);
}

export function effectiveUrl(baseUrl: string, pageOrigin: string): URL | null {
  try {
    return new URL(baseUrl === '' ? pageOrigin : baseUrl);
  } catch {
    return null;
  }
}

export function isCrossOrigin(baseUrl: string, pageOrigin: string): boolean {
  if (baseUrl === '') {
    return false;
  }
  const target = effectiveUrl(baseUrl, pageOrigin);
  return target !== null && target.origin !== pageOrigin;
}
