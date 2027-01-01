// Saves the whole game on first visit, then always plays from the saved copy.
// 'reload' makes sure an update is fetched from the host, never from the browser's own older copy.
const NAME = 'valley-jet-16';
const FILES = ['./', 'index.html', 'game.js', 'three.min.js', 'fonts.css', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
// Clears only this game's own old copies. Other games on the same site keep theirs.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('valley-jet') && n !== NAME).map(n => caches.delete(n)))).then(() => clients.claim())));
const HOME = new URL('./', location).pathname, mine = u => u.origin === location.origin && u.pathname.startsWith(HOME) && !u.pathname.slice(HOME.length).includes('/');
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && mine(new URL(e.request.url))) e.respondWith(caches.open(NAME).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
