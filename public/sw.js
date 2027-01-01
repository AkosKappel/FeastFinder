// Offline support and faster repeat visits. Pages: network first, falling back to the cached app
// shell (the app renders every route in the browser). Built assets: cache first, their names change
// with every build. Recipe data: stale-while-revalidate. Images: cache first, capped.
// The worker only sees requests once it controls the page, so offline use starts from the second visit.
const VERSION = 'v1';
const SHELL = `shell-${VERSION}`;
const ASSETS = `assets-${VERSION}`;
const DATA = `data-${VERSION}`;
// Apart from the others: the first version also kept photos that had failed to load.
const IMAGES = 'images-v2';
const BASE = new URL('./', self.location).pathname;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(SHELL).then(cache => cache.add(BASE)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  const current = [SHELL, ASSETS, DATA, IMAGES];
  event.waitUntil(
    caches
      .keys()
      .then(names => Promise.all(names.filter(name => !current.includes(name)).map(name => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

// Keeps a cache from growing without bound by dropping its oldest entries.
const putCapped = async (cacheName, request, response, maxEntries) => {
  const cache = await caches.open(cacheName);
  await cache.put(request, response);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - maxEntries)).map(key => cache.delete(key)));
};

// Cache writes run in the background (event.waitUntil), so a slow or failed write (for example a
// full storage quota) never delays or breaks the response itself.
const saveInBackground = (event, cacheName, request, response, maxEntries) =>
  event.waitUntil(putCapped(cacheName, request, response, maxEntries).catch(() => {}));

const networkFirstPage = async (request, event) => {
  try {
    const response = await fetch(request);
    // Every page is the same app shell; GitHub Pages sends deep links with status 404, so store the
    // body as a plain 200. Keeping the latest shell keeps it in step with the assets in the cache.
    // Files opened directly, such as the sitemap, are not the shell.
    const isPage = response.headers.get('content-type')?.includes('text/html');
    if (isPage && (response.ok || response.status === 404)) {
      const copy = response.clone();
      event.waitUntil(
        copy
          .blob()
          .then(body => putCapped(SHELL, BASE, new Response(body, { headers: copy.headers }), 1))
          .catch(() => {}),
      );
    }
    return response;
  } catch {
    return (await caches.match(BASE)) ?? Response.error();
  }
};

const cacheFirst = async (request, event, cacheName, maxEntries) => {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) saveInBackground(event, cacheName, request, response.clone(), maxEntries);
  return response;
};

const staleWhileRevalidate = async (request, event) => {
  const cached = await caches.match(request);
  const update = fetch(request).then(response => {
    if (response.ok) saveInBackground(event, DATA, request, response.clone(), 300);
    return response;
  });
  if (cached) {
    event.waitUntil(update.catch(() => {}));
    return cached;
  }
  return update;
};

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstPage(request, event));
  } else if (url.origin === self.location.origin && url.pathname.startsWith(`${BASE}assets/`)) {
    event.respondWith(cacheFirst(request, event, ASSETS, 100));
  } else if (
    (url.origin === self.location.origin && url.pathname.startsWith(`${BASE}data/`)) ||
    (url.hostname === 'www.themealdb.com' && url.pathname.startsWith('/api/'))
  ) {
    event.respondWith(staleWhileRevalidate(request, event));
  } else if (request.destination === 'image') {
    // Asking with CORS shows whether a photo from TheMealDB loaded, so a failed one is not kept, and stops
    // browsers from counting each photo as several MB of storage, as they do for opaque responses.
    const photo = new Request(request.url, { mode: 'cors', credentials: 'omit' });
    event.respondWith(cacheFirst(photo, event, IMAGES, 60));
  }
});

// A tap on "Timer is done" goes back to the open app, where the timer is, or opens the recipe again.
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(([latest]) => (latest ? latest.focus() : self.clients.openWindow(event.notification.data?.url ?? BASE))),
  );
});
