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
const CACHE = 'empires-0.51.0-602f23dc6b';
const FILES = ["./","404.html","assets/definitions-BdWVgBTV.js","assets/definitions-DlpntO5o.js","assets/dist-62TeNfsI.js","assets/esm-CYOM-cMW.js","assets/esm-ChMnf4Ca.js","assets/esm-CpDNG-VA.js","assets/esm-DtmpD7uf.js","assets/index-QgL5kM9N.css","assets/index-yHaMIIEG.js","assets/preload-helper-DclECHGd.js","assets/three-CrSL135-.js","assets/web-BfhmW3-l.js","assets/web-C7Yf4tsy.js","assets/web-rXY9f0hC.js","assets/web-zfARtAVT.js","favicon.svg","icons/icon-180.png","icons/icon-192.png","icons/icon-32.png","icons/icon-512.png","icons/maskable-512.png","manifest.webmanifest","og-image.png","privacidad/index.html","privacy/index.html","third-party-licenses.txt","index.html"];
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
