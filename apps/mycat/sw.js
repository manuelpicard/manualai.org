// Offline-Betrieb dieser App. Erzeugt von mobile/build.mjs aus mobile/sw.js, nicht von Hand ändern.
// Seiten: erst das Netz, damit neue Fassungen sofort ankommen. Ohne Netz: letzte geladene Fassung.
const SCOPE = new URL(self.registration.scope).pathname;
const PREFIX = 'handy-app:' + SCOPE + ':';
const CACHE = PREFIX + 'v1';
const CORE = ['./', 'manifest.webmanifest', 'icons/icon-192.png'];
const EXTRA = ['cats&dogs/', 'legal/privacy.html', 'legal/impressum.html'];
const WAIT_MS = 3000;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE.map((url) => new Request(url, { cache: 'reload' })));
    // Unterseiten dürfen fehlen, ohne dass die Installation scheitert.
    await Promise.allSettled(EXTRA.map((url) => cache.add(new Request(pageKey(url), { cache: 'reload' }))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  event.respondWith(answer(event, request, request.mode === 'navigate'));
});

async function answer(event, request, isPage) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(isPage ? pageKey(request.url) : request);
  const network = (async () => {
    const response = await fetch(request, isPage ? { cache: 'no-cache' } : undefined);
    if (response.ok && response.type === 'basic' && response.status !== 206) {
      await cache.put(isPage ? pageKey(request.url) : request, response.clone());
    }
    return response;
  })();
  if (!saved) return network;
  event.waitUntil(network.catch(() => {}));
  // Bilder und Daten kommen sofort aus dem Speicher und werden im Hintergrund erneuert.
  if (!isPage) return saved;
  const late = new Promise((resolve) => setTimeout(resolve, WAIT_MS, saved));
  const fresh = network.then((response) => (response.status >= 500 ? saved : response), () => saved);
  return Promise.race([fresh, late]);
}

// Eine Seite hat genau einen Schlüssel, egal ob mit ?x=1 oder mit %26 statt & aufgerufen.
function pageKey(address) {
  const { origin, pathname } = new URL(address, self.registration.scope);
  return origin + pathname.replaceAll('%26', '&');
}
