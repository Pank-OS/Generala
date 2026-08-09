/* Cachea la app para que funcione sin conexión.
   Al cambiar los archivos, subir CACHE_VERSION (y el ?v= del index.html). */
const CACHE_VERSION = 'generala-v3';
const ASSETS = [
  '.',
  'index.html',
  'style.css?v=3',
  'app.js?v=3',
  'translations.js?v=3',
  'manifest.json',
  'icon-192.png',
  'icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      // De a uno: si algún archivo falla, el resto igual queda cacheado.
      .then(cache => Promise.allSettled(ASSETS.map(url => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  // Red primero para todo, con la copia cacheada como respaldo.
  // Antes los estáticos se servían desde la caché primero, y eso hacía que un
  // cambio en app.js o style.css recién se viera en la segunda visita.
  event.respondWith(
    fetch(request)
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE_VERSION).then(c => c.put(request, copy));
        return res;
      })
      .catch(() => caches.match(request)
        .then(r => r || (request.mode === 'navigate' ? caches.match('index.html') : undefined)))
  );
});
