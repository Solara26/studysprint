/**
 * StudySprint service worker (Phase 6) — hand-rolled, zero dependencies.
 *
 * Strategy, chosen for how this app actually works:
 *  - App shell + static assets: cached (below), so the app OPENS offline
 *    and repeat visits are instant.
 *  - Navigations: network-first, falling back to the cached shell when
 *    offline. StudySprint is a live, collaborative app — offline, the
 *    shell loads and the data features show their own "reconnecting"
 *    states; nothing pretends stale data is fresh.
 *  - Build chunks under /assets/ are content-hashed by Vite, so
 *    cache-first is safe: a new deploy produces new URLs. (The app's
 *    stale-chunk recovery still guards the page/SW version skew case.)
 *  - API calls, websockets and anything cross-origin are NEVER
 *    intercepted — live data must be live.
 *
 * RELEASE CHECKLIST: bump VERSION on every deploy that changes the
 * shell, so old caches are dropped on activation. The caches are also
 * version-namespaced, so a forgotten bump self-heals on the next one.
 */

const VERSION = 'studysprint-sw-v1-phase6'
const STATIC_CACHE = `${VERSION}-static`
const RUNTIME_CACHE = `${VERSION}-runtime`

const SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.ico',
  '/icons/gia.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE)
      // allSettled: one missing icon must not sink the whole install.
      await Promise.allSettled(SHELL_URLS.map((url) => cache.add(url)))
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((key) => !key.startsWith(VERSION))
          .map((key) => caches.delete(key)),
      )
      await self.clients.claim()
    })(),
  )
})

function isDataRequest(url) {
  return (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/ws/') ||
    url.pathname.startsWith('/internal/') ||
    url.pathname.startsWith('/_deepspace/')
  )
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (isDataRequest(url)) return // live data: straight to the network

  // Navigations: network-first, cached shell as the offline fallback.
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(request)
          const cache = await caches.open(STATIC_CACHE)
          void cache.put('/index.html', fresh.clone())
          return fresh
        } catch {
          const cache = await caches.open(STATIC_CACHE)
          return (
            (await cache.match('/index.html')) ??
            (await cache.match('/')) ??
            Response.error()
          )
        }
      })(),
    )
    return
  }

  // Content-hashed build assets: cache-first (immutable by URL).
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(RUNTIME_CACHE)
        const hit = await cache.match(request)
        if (hit) return hit
        const fresh = await fetch(request)
        if (fresh.ok) void cache.put(request, fresh.clone())
        return fresh
      })(),
    )
    return
  }

  // Everything else static (icons, manifest): stale-while-revalidate.
  event.respondWith(
    (async () => {
      const cache = await caches.open(STATIC_CACHE)
      const hit = await cache.match(request)
      const network = fetch(request)
        .then((fresh) => {
          if (fresh.ok) void cache.put(request, fresh.clone())
          return fresh
        })
        .catch(() => null)
      return hit ?? (await network) ?? Response.error()
    })(),
  )
})
