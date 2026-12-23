const CACHE_NAME = 'aula-virtual-v128';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/direccion-fondo.jpg',
  './assets/pizarron-corcho.png',
  './assets/auditorio-fondo.jpg',
  './assets/graduacion.mp3',
  './assets/puerta-negra-doble.png'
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
    try {
      response = await fetch(
        request.mode === 'navigate'
          ? new Request(request, { cache: 'no-store' })
          : request
      );
    } catch (networkError) {
      const cachedResponse = await caches.match(request);
      if (cachedResponse) return cachedResponse;
      throw networkError;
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
