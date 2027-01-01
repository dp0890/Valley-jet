// Keeps Lights On playable offline. Uses the newest copy when online, the saved one otherwise.
const NAME = 'lights-on-1';
const FILES = ['./', 'index.html', 'style.css', 'engine.js', 'art.js', 'levels.js', 'house.js', 'board.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'fonts/barlow-latin-400-normal.woff2', 'fonts/barlow-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-700-normal.woff2'];
const fill = () => caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))));
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(fill()); });
// Only ever removes this app's own old copies. The jet game on the same site has its own.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('lights-on-') && n !== NAME).map(n => caches.delete(n)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(NAME), hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) e.waitUntil(c.put(e.request, r.clone())); return r; });
    if (!hit) return net;
    return Promise.race([net, new Promise(r => setTimeout(() => r(hit), 2500))]).catch(() => hit);
  })());
});
