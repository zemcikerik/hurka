import type { ValueList } from './config';

interface Format {
  pattern: RegExp;
  expected: string;
}

export const PASSWORD_HASH: Format = {
  pattern: /^\$2[aby]\$(0[4-9]|1[0-4])\$[./A-Za-z0-9]{53}$/,
  expected: 'a bcrypt hash, starting with $2b$ or $2y$ and with a cost of at most 14',
};

export const USER_NAME: Format = {
  pattern: /^[!-9;-~]{1,300}$/,
  expected: 'printable ASCII characters without spaces and colons',
};

export const VALUE_FORMATS: Record<ValueList, Format> = {
  allowed_hosts: {
    pattern: /^(?=.{1,300}$)[a-z0-9_-]+(\.[a-z0-9_-]+)*$/i,
    expected: 'a name such as print.example.com, without a scheme or port',
  },
  allowed_origins: {
    pattern:
      /^(?=.{1,300}$)https?:\/\/([a-z0-9_-]+(\.[a-z0-9_-]+)*|\[[0-9a-f:.]+\])(:[0-9]{1,5})?$/i,
    expected: 'an origin such as https://app.example.com, without a path',
  },
  tokens_sha256: {
    pattern: /^[0-9a-f]{64}$/i,
    expected: 'a SHA-256 hash of 64 hexadecimal digits',
  },
};

const IPV4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

export const isIpv4Address = (text: string) => IPV4.test(text);

export function isIpAddress(text: string): boolean {
  return isIpv4Address(text) || (/^[0-9a-f:.]+$/i.test(text) && URL.canParse(`http://[${text}]`));
}
