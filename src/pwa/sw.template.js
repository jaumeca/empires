/*
 * EMPIRES service worker (0.39.0, D-122). Generated at build time from
 * src/pwa/sw.template.js: __CACHE__ and __FILES__ are filled with this build's
 * version and its exact file list, so every version has its own cache and its
 * files never mix with another version's.
 * - Install: the whole game is stored (it then works offline after the first visit).
 * - It does NOT take over by itself: a new version waits until the player chooses
 *   to update (after saving) or every tab of the old one is closed.
 * - Navigation: network first (an online player always gets the current page),
 *   the stored page offline. Assets: stored copy first (their names carry a hash).
 * - Saves are never here: they live in localStorage / IndexedDB, untouched by caches.
 */
const CACHE = '__CACHE__';
const FILES = __FILES__;
const scope = self.registration.scope;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new URL(f, scope).toString()))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('empires-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match(new URL('index.html', scope).toString(), { cacheName: CACHE })));
    return;
  }
  event.respondWith(caches.match(req, { cacheName: CACHE }).then((hit) => hit || fetch(req)));
});
