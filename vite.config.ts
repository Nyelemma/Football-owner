import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Writes sw.js, which lets the game open without a connection.
 * Pages always come from the network first, so a new version is never held back by an old copy.
 * Saved careers live in IndexedDB and are never touched here.
 */
function offline(): Plugin {
  return {
    name: 'chairman-offline', apply: 'build', enforce: 'post',
    generateBundle(_o, bundle) {
      const own = readdirSync('public', { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${f.parentPath.replace(/\\/g, '/').replace(/^public\/?/, '')}/${f.name}`.replace(/^\//, ''));
      const files = ['./', ...own, ...Object.keys(bundle).filter((f) => f !== 'index.html' && !f.endsWith('.map') && !f.endsWith('.woff'))]; const v = createHash('sha256').update(files.join()).digest('hex').slice(0, 10);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: `const CACHE = 'chairman-${v}', FILES = ${JSON.stringify(files)};
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => c.add(new Request(f, { cache: 'reload' })).catch(() => undefined))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('chairman-') && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).catch(() => caches.match('./', { ignoreSearch: true }).then((x) => x || Response.error()))); return; }
  e.respondWith(caches.match(r).then((x) => x || fetch(r)));
});
` });
    },
  };
}

// Relative base: the same build works on GitHub Pages (/Football-owner/), Vercel, or any sub-folder.
export default defineConfig({
  base: './',
  plugins: [react(), offline()],
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  test: { testTimeout: 120_000 },
});
