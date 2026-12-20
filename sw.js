// Offline cache for the Cart wall app. Bump VERSION (and APP_VERSION in index.html) when files change.
const VERSION = 'cartwall-v5';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-512.png'];
// Always skip the browser's HTTP cache, so updates are never hidden by it.
const fresh = url => fetch(new Request(url, { cache: 'reload' }));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f => fresh(f).then(r => r.ok && c.put(f, r))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Online: get the latest (give up after 3 s on bad Wi-Fi). Offline: use the saved copy.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './index.html' : e.request;
  e.respondWith(caches.open(VERSION).then(async c => {
    const net = fresh(e.request.url).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
    const timeout = new Promise(res => setTimeout(res, 3000));
    try {
      const r = await Promise.race([net, timeout]);
      if (r) return r;
    } catch (_) {}
    return (await c.match(key, { ignoreSearch: true })) || (await c.match('./index.html')) || net;
  }));
});
