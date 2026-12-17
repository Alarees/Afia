// Service Worker لعافية — يخزّن الهيكل الأساسي والأصول الثابتة، ويعرض صفحة عدم الاتصال عند الحاجة.
// بيانات الـAPI لا تُخزَّن أبداً لضمان أن المستخدم يرى أحدث بيانات الأماكن.
const VERSION = 'afia-v1'
const PAGES_CACHE = `${VERSION}-pages`
const ASSETS_CACHE = `${VERSION}-assets`
const SHELL = ['/', '/offline.html', '/manifest.webmanifest', '/logo.svg', '/favicon-192.png', '/favicon-512.png', '/apple-touch-icon.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(PAGES_CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  // لا تعترض طلبات الـAPI ولا نقاط الصحة أو الخرائط الداخلية
  if (url.pathname.startsWith('/api/') || url.pathname === '/healthz') return

  if (req.mode === 'navigate') {
    // الصفحات: الشبكة أولاً، ثم النسخة المخزنة، ثم صفحة عدم الاتصال
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) caches.open(PAGES_CACHE).then((c) => c.put(req, res.clone()))
          return res
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('/offline.html')))
    )
    return
  }

  // الأصول (JS/CSS/خطوط/صور): عرض سريع من الذاكرة مع تحديث في الخلفية
  event.respondWith(
    caches.open(ASSETS_CACHE).then((cache) =>
      cache.match(req).then((cached) => {
        const network = fetch(req)
          .then((res) => {
            if (res.ok && res.type === 'basic') cache.put(req, res.clone())
            return res
          })
          .catch(() => cached)
        return cached || network
      })
    )
  )
})
