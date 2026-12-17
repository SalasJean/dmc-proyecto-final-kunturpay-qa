// Service Worker seguro KunturPay PWA — NUNCA cachea /v1/* ni datos financieros/PII (HYP-20)
const STATIC_CACHE = 'kunturpay-static-v1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k))),
    ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Politica Zero PII Cache: toda llamada API pasa directo a red sin cachear
  if (url.pathname.startsWith('/v1/') || url.pathname.startsWith('/qa/')) {
    return;
  }
});
