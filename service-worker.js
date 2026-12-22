/* Cachea la app para que funcione sin conexión.
   Al cambiar los archivos, subir CACHE_VERSION (y el ?v= del index.html). */
const CACHE_VERSION = 'generala-v10';
const ASSETS = [
  '.',
  'index.html',
  'style.css?v=10',
  'app.js?v=10',
  'translations.js?v=10',
  'manifest.json',
  'icon-192.png',
  'icon-512.png',
  'MUSICA%20GENERALA.mp3',
  'MUSICA%20GENERALA%202.mp3'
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

  event.respondWith(
    fetch(request)
      .then(res => {
        if (res.ok && res.status !== 206) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then(c => c.put(request, copy));
        }
        return res;
      })
      .catch(() => caches.match(request)
        .then(r => r || (request.mode === 'navigate' ? caches.match('index.html') : undefined)))
  );
});
