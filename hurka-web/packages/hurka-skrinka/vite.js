import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite-plus';
import svelteConfig from './svelte.js';

const {
  HURKA_API_TARGET,
  HURKA_TLACIC_URL,
  HURKA_TLACIC_USERNAME,
  HURKA_TLACIC_PASSWORD,
  HURKA_TLACIC_PASSWORD_FILE,
  HURKA_TLACIC_TOKEN,
} = process.env;

function presetPassword() {
  if (!HURKA_TLACIC_PASSWORD_FILE) {
    return HURKA_TLACIC_PASSWORD;
  }
  if (HURKA_TLACIC_PASSWORD) {
    throw new Error('Set either HURKA_TLACIC_PASSWORD or HURKA_TLACIC_PASSWORD_FILE');
  }
  const password = readFileSync(HURKA_TLACIC_PASSWORD_FILE, 'utf8').replace(/\n+$/, '');
  if (!password) {
    throw new Error('HURKA_TLACIC_PASSWORD_FILE is empty');
  }
  return password;
}

function presetAuthorization() {
  const password = presetPassword();
  if (!HURKA_TLACIC_USERNAME !== !password) {
    throw new Error('HURKA_TLACIC_USERNAME and HURKA_TLACIC_PASSWORD must be set together');
  }
  if (HURKA_TLACIC_TOKEN && HURKA_TLACIC_USERNAME) {
    throw new Error('Set either HURKA_TLACIC_TOKEN, or HURKA_TLACIC_USERNAME and _PASSWORD');
  }
  if (HURKA_TLACIC_TOKEN) {
    return `Bearer ${HURKA_TLACIC_TOKEN}`;
  }
  if (HURKA_TLACIC_USERNAME) {
    const login = `${HURKA_TLACIC_USERNAME}:${password}`;
    return `Basic ${Buffer.from(login).toString('base64')}`;
  }
  return null;
}

const customProxy = {
  '/api': { target: HURKA_API_TARGET ?? 'http://127.0.0.1:8088', changeOrigin: true },
};

function presetConnection() {
  const authorization = presetAuthorization();

  if (!HURKA_TLACIC_URL) {
    if (authorization) {
      throw new Error('A login needs HURKA_TLACIC_URL to be set too');
    }
    return { proxy: customProxy, plugins: [] };
  }

  const headers = authorization ? { authorization } : {};
  const target = createHash('sha256').update(HURKA_TLACIC_URL).digest('hex').slice(0, 16);
  const connection = authorization ? 'fixed' : `login:${target}`;

  const configure = (proxy) => {
    proxy.on('proxyRes', (response) => {
      delete response.headers['www-authenticate'];
    });
  };

  return {
    proxy: { '/api': { target: HURKA_TLACIC_URL, changeOrigin: true, headers, configure } },
    plugins: [
      {
        name: 'hurka-connection',
        apply: 'serve',
        transformIndexHtml: (html) =>
          html.replace(
            '<meta name="hurka-connection" content="custom"',
            `<meta name="hurka-connection" content="${connection}"`,
          ),
      },
    ],
  };
}

export function hurkaApp({ port }) {
  const { proxy, plugins } = presetConnection();
  return defineConfig({
    plugins: [svelte(svelteConfig), ...plugins],
    base: './',
    server: { port, proxy },
    preview: { proxy: customProxy },
    build: {
      assetsInlineLimit: 0,
    },
    worker: { format: 'es' },
    css: {
      preprocessorOptions: {
        scss: {
          quietDeps: true,
        },
      },
    },
  });
}
