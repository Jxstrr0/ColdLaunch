// Lets the game start with no signal. Everything is fetched as usual, and a copy of it is kept. Only when the network can't be
// reached is the copy used, so a new version is never held back by an old one.
// The browser may hold a file for ten minutes without asking if there is a newer one. Scripts made for each other could then come
// from two versions, and the game would not start. So the page, its scripts and its styles are always asked about.
// Voices and ships you have not met yet are not here, so offline you can sail what you have sailed before.
const KEPT = 'cold-launch-files';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const { request } = e,
    url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  const name = url.origin + url.pathname; // the same file, whatever comes after the ?
  const code = request.mode === 'navigate' || /\.(js|css)$/.test(url.pathname);
  e.respondWith(
    (code ? fetch(request.url, { cache: 'no-cache' }) : fetch(request)).then(
      r => {
        if (r.status === 200) {
          const copy = r.clone();
          e.waitUntil(caches.open(KEPT).then(c => c.put(name, copy)).catch(() => {})); // no room: play on without
        }
        return r;
      },
      async () => (await caches.match(name)) || Response.error(),
    ),
  );
});
