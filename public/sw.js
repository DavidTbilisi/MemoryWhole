// Offline cache for MNEMONIC Training Console.
// Pages: network-first (fresh deploys win, cache when offline).
// Built assets + images (incl. cross-origin peg images): cache-first.
// Everything else (Firebase, APIs) goes straight to the network.
const CACHE = 'mnemonic-v1';
const SHELL = ['./', 'site.webmanifest', 'favicon.ico', 'favicon-32x32.png', 'android-chrome-192x192.png', 'android-chrome-512x512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL);
    // Hashed bundles are only named inside index.html: cache them now so the first visit already works offline.
    const html = await (await cache.match('./')).text();
    const assets = [...html.matchAll(/(?:src|href)="([^"]*assets\/[^"]+)"/g)].map((m) => m[1]);
    await cache.addAll(assets);
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put('./', copy));
      return res;
    }).catch(() => caches.match('./')));
    return;
  }

  if ((sameOrigin && url.pathname.startsWith(new URL('./', self.location).pathname)) || req.destination === 'image') {
    // shortcut: old hashed bundles stay cached until CACHE is bumped; bump it if storage ever matters.
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok || res.type === 'opaque') {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    })));
  }
});
