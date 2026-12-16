/* مذاكرة — service worker: يخلي التطبيق يفتح أوفلاين بعد أول زيارة */
const CACHE = 'mzakra-1.5-v1';
const START = '/Study-preview/';
const PRECACHE = [
  START,
  START + 'index.html',
  START + 'manifest.webmanifest',
  START + 'icon-192.png',
  START + 'icon-512.png',
  START + 'maskable-512.png',
  START + 'apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(PRECACHE.map(u => new Request(u, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // صفحات: جرّب الشبكة الأول، ولو مفيش نت ارجع للنسخة المحفوظة
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const c = await caches.open(CACHE);
        c.put(START, fresh.clone());
        return fresh;
      } catch (err) {
        const c = await caches.open(CACHE);
        return (await c.match(req)) || (await c.match(START)) || (await c.match(START + 'index.html')) || Response.error();
      }
    })());
    return;
  }

  // باقي الملفات: من الكاش الأول مع تحديث في الخلفية
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req);
    const net = fetch(req).then(r => {
      if (r && r.ok) c.put(req, r.clone());
      return r;
    }).catch(() => null);
    return hit || (await net) || Response.error();
  })());
});
