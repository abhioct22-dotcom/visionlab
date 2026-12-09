import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Writes sw.js after the build with a precache list of every emitted file,
 * so the whole app works offline after the first visit.
 */
function serviceWorkerPlugin(): Plugin {
  return {
    name: 'visionlab-sw',
    apply: 'build',
    generateBundle(_options, bundle) {
      // Skip source maps, legacy .woff duplicates and non-Latin font subsets (cached on first use instead).
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map') && !f.endsWith('.woff') && !/(cyrillic|greek|vietnamese)/.test(f));
      const staticFiles = [
        'manifest.webmanifest',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'icons/icon-maskable-512.png',
        'icons/apple-touch-icon.png',
        'icons/favicon.svg',
      ];
      const version = Date.now().toString(36);
      const precache = ['./', './index.html', ...[...files, ...staticFiles].map((f) => './' + f)];
      const source = `/* VisionLab service worker - generated at build time */
const CACHE = 'visionlab-${version}';
const PRECACHE = ${JSON.stringify(Array.from(new Set(precache)), null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('visionlab-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // App shell: serve cached index.html so the app opens offline.
    event.respondWith(fetch(req).catch(() => caches.match('./index.html', { ignoreSearch: true, ignoreVary: true })));
    return;
  }
  event.respondWith(
    caches.match(req, { ignoreSearch: true, ignoreVary: true }).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    }))
  );
});
`;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), serviceWorkerPlugin()],
  build: { target: 'es2020', sourcemap: false },
});
