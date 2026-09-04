const CACHE_NAME = 'bookydou-app-v3'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.add('/')),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter((cacheName) => cacheName !== CACHE_NAME)
          .map((cacheName) => caches.delete(cacheName)),
      ),
    ),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) {
    return
  }

  if (event.request.url.includes('/api/')) {
    return
  }

  const mettreEnCache = async () => {
    const reponse = await fetch(event.request)

    if (reponse.ok) {
      const cache = await caches.open(CACHE_NAME)
      await cache.put(event.request, reponse.clone())
    }

    return reponse
  }

  event.respondWith(
    caches.match(event.request).then(async (reponseEnCache) => {
      if (reponseEnCache) {
        event.waitUntil(mettreEnCache().catch(() => undefined))
        return reponseEnCache
      }

      try {
        return await mettreEnCache()
      }
      catch {
        if (event.request.mode === 'navigate') {
          return (await caches.match('/')) ?? Response.error()
        }

        return Response.error()
      }
    }),
  )
})
