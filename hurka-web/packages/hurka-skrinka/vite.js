import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite-plus';
import svelteConfig from './svelte.js';

export function hurkaApp({ port }) {
  const target = process.env.HURKA_API_TARGET ?? 'http://127.0.0.1:8088';
  const proxy = { '/api': { target, changeOrigin: true } };
  return defineConfig({
    plugins: [svelte(svelteConfig)],
    base: './',
    server: { port, proxy },
    preview: { proxy },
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
