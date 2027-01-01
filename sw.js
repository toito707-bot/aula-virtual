const CACHE_NAME = 'aula-virtual-v258';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/puerta-laboratorio.png'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS))
      .catch(() => {})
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

  const isNavigate = request.mode === 'navigate' || request.url.endsWith('/index.html');

  event.respondWith((async () => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    try {
      const response = isNavigate
        ? await fetch('./index.html', { cache: 'no-cache', signal: controller.signal })
        : await fetch(request, { signal: controller.signal });

      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(isNavigate ? './index.html' : request, response.clone()).catch(() => {});
      }
      return response;
    } catch (networkError) {
      const cached = isNavigate
        ? (await caches.match('./index.html')) || (await caches.match(request))
        : await caches.match(request);
      if (cached) return cached;
      throw networkError;
    } finally {
      clearTimeout(timeoutId);
    }
  })());
});
