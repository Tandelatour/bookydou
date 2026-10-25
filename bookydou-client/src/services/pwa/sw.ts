/// <reference lib="WebWorker" />

import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { ExpirationPlugin } from 'workbox-expiration'
import { StaleWhileRevalidate } from 'workbox-strategies'

declare let self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<unknown>
}

// Chaque déploiement génère une liste révisée de ressources : une page HTML et
// ses chunks restent ainsi toujours issus de la même version de l'application.
precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()

// Seulement les couvertures publiques des fournisseurs connus. Les réponses
// opaques sont revérifiées en arrière-plan pour ne pas conserver une erreur.
registerRoute(
  ({ request, url }) => request.destination === 'image' && url.protocol === 'https:' && (
    (url.hostname === 'covers.openlibrary.org' && url.pathname.startsWith('/b/'))
    || (url.hostname === 'books.google.com' && url.pathname === '/books/content')
  ),
  new StaleWhileRevalidate({
    cacheName: 'bookydou-couvertures-publiques-v1',
    plugins: [new ExpirationPlugin({
      maxEntries: 24,
      maxAgeSeconds: 7 * 24 * 60 * 60,
      purgeOnQuotaError: true,
    })],
  }),
)

// Nettoie le cache utilisé par le worker historique une fois la nouvelle
// version activée, sans interrompre la session qu'il contrôlait encore.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((nomsCaches) => Promise.all(
      nomsCaches
        .filter((nomCache) => /^bookydou-app-v\d+$/.test(nomCache))
        .map((nomCache) => caches.delete(nomCache)),
    )),
  )
})

// Une nouvelle version attend en principe la fermeture de l'application. Le bandeau
// « Mettre à jour » demande son activation immédiate ; la page se recharge aussitôt,
// ce qui évite de mélanger les fichiers de deux versions.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'ACTIVER_NOUVELLE_VERSION') {
    void self.skipWaiting()
  }
})

// Le shell reste disponible hors connexion. Les requêtes API ne sont pas
// interceptées : aucune donnée privée ni aucun jeton ne rejoint le cache PWA.
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), {
  denylist: [/^\/api\//],
}))
