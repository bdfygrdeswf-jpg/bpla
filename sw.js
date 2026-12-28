// Service Worker — офлайн-кэш справочника БПЛА
const CACHE = 'drones-ref-v1';

// Ядро: страница, манифест, иконки. Фото кэшируются по мере показа.
const CORE = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// Установка: скачать и положить в кэш всё ядро
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

// Активация: удалить старые версии кэша и сразу вступить в силу
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Запросы: сначала кэш, если нет — сеть и сохранить копию
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  e.respondWith(
    caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        const copy = res.clone();
        if (res.ok || res.type === 'opaque') {
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => {
        // Нет сети и нет в кэше — для перехода по адресу отдаём страницу из кэша
        if (req.mode === 'navigate') return caches.match('./index.html');
      });
    })
  );
});
