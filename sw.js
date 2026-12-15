// Lightweight cross-platform build guide & status note
const CROSS_PLATFORM_CACHE = 'glyde-shell-v1';
const SHELL_FILES = ['./', './index.html', './assets/css/site.css', './assets/js/products.js', './assets/js/site.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CROSS_PLATFORM_CACHE).then((c) => c.addAll(SHELL_FILES)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
