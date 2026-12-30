// Nibras service worker: precache the app shell, always try the network first
// so fixes and content updates arrive immediately, and fall back to the cache
// (including the cached shell for navigations) when offline.

const CACHE = 'nibras-v3'

const SHELL = [
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/app.js',
  './js/content.js',
  './js/i18n.js',
  './js/markdown.js',
  './js/quiz-view.js',
  './js/search.js',
  './js/session.js',
  './js/store.js',
  './js/theme.js',
  './js/ui.js',
  './js/views.js',
  './icons/icon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/favicon.png',
  './packs/catalog.json',
  './packs/demo/pack.json',
  './packs/demo/questions.json',
  './packs/demo/pages/html-1.md',
  './packs/demo/pages/html-2.md',
  './packs/demo/pages/css-1.md',
  './packs/demo/pages/css-2.md',
  './packs/demo/pages/js-1.md',
  './packs/demo/pages/js-2.md',
  './packs/demo-bigo/pack.json',
  './packs/demo-bigo/questions.json',
  './packs/demo-bigo/pages/big-o-1.md',
  './packs/demo-bigo/pages/big-o-2.md',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

function networkFirst(request, fallbackUrl) {
  return fetch(request)
    .then((response) => {
      if (response && response.ok) {
        const copy = response.clone()
        caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {})
      }
      return response
    })
    .catch(async () => {
      const cached = await caches.match(request)
      if (cached) return cached
      if (fallbackUrl) {
        const fallback = await caches.match(fallbackUrl)
        if (fallback) return fallback
      }
      return new Response('غير متصل بهذا المحتوى بعد.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })
    })
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, './index.html'))
    return
  }

  event.respondWith(networkFirst(request))
})
