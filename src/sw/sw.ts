/// <reference lib="webworker" />
import { precacheAndRoute, createHandlerBoundToURL, cleanupOutdatedCaches } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: (string | { url: string; revision: string | null })[] }

cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting()
})

// ---------- notificações ----------
self.addEventListener('push', (event) => {
  let d: { title?: string; body?: string; url?: string; tag?: string } = {}
  try { d = event.data ? event.data.json() : {} } catch { d = { title: 'Organizador', body: event.data?.text() } }
  event.waitUntil(
    self.registration.showNotification(d.title || 'Organizador', {
      body: d.body || '',
      icon: '/sol-192.png',
      badge: '/sol-192.png',
      tag: d.tag,
      data: { url: d.url || '/agenda' }
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/'
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const c of all) {
      if ('focus' in c) { await (c as WindowClient).navigate(url).catch(() => null); return (c as WindowClient).focus() }
    }
    return self.clients.openWindow(url)
  })())
})
