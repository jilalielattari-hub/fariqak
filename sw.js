// Fariqak service worker — relative paths so it works at domain root
// (Cloudflare Pages) AND under a subpath (GitHub Pages /fariqak/).
const CACHE = 'fariqak-hybrid-v1';
const SHELL = ['./', 'index.html', 'manifest.json', 'privacy.html', 'hybrid-engine.js',
  'icons/icon-192.png', 'icons/icon-512.png',
  'icons/icon-maskable-192.png', 'icons/icon-maskable-512.png', 'icons/icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.allSettled(SHELL.map((u) =>
        fetch(u, { cache: 'reload' }).then((r) => { if (r.ok) return c.put(u, r); }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Never cache AI provider calls or non-GET requests.
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // HTML/navigation: always revalidate — GitHub Pages sends max-age=600,
  // which otherwise serves a stale index.html (old JS) for up to 10 minutes.
  const isHtml = e.request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
  e.respondWith(
    fetch(e.request, isHtml ? { cache: 'no-cache' } : undefined)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })
        .then((hit) => hit || caches.match('index.html')))
  );
});
