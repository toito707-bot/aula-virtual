const CACHE_NAME = 'aula-virtual-v138';
const ASSETS = [
  './index.html',
  './manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(names => Promise.all(
        names.filter(name => name !== CACHE_NAME).map(name => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    let response;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);
    try {
      response = await fetch(
        request.mode === 'navigate'
          ? new Request(request, { cache: 'no-store', signal: controller.signal })
          : new Request(request, { signal: controller.signal })
      );
    } catch (networkError) {
      const cachedResponse = request.mode === 'navigate'
        ? await caches.match('./index.html')
        : await caches.match(request);
      if (cachedResponse) return cachedResponse;
      throw networkError;
    } finally {
      clearTimeout(timeoutId);
    }

    if (response.ok) {
      try {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      } catch (cacheError) {
        console.warn('No se pudo actualizar la caché del Aula Virtual:', cacheError);
      }
    }
    return response;
  })());
});
