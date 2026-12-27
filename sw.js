const CACHE_NAME = 'taisugar-offline-v5';
const CORE_ASSETS = ['./', './index.html', './manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (!event.request.url.startsWith('http')) return;

  const updateCache = caches.open(CACHE_NAME).then((cache) =>
    fetch(event.request)
      .then((response) => {
        if (response && (response.status === 200 || response.type === 'opaque')) {
          cache.put(event.request, response.clone());
        }
        return response;
      })
      .catch(() => null)
  );

  event.waitUntil(updateCache);

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return updateCache.then((res) => {
        if (res) return res;
        if (event.request.mode === 'navigate') {
          return caches
            .match('./index.html')
            .then((fallback) => fallback || caches.match('./'));
        }
        return Response.error();
      });
    })
  );
});
