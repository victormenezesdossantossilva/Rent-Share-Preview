/* SwapStay service worker: push + network-only fetch. No private/API data is cached. */
self.addEventListener('install', event => { self.skipWaiting(); });
self.addEventListener('activate', event => { event.waitUntil(self.clients.claim()); });
// Network-only: never cache Supabase responses, sessions, messages, or user data.
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(fetch(request));
});
self.addEventListener('push', event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch (_) {}
  const title = payload.title || 'SwapStay';
  const options = {
    body: payload.body || 'Você tem uma nova atualização.',
    icon: '/icon-192.svg',
    badge: '/icon-192.svg',
    data: { url: payload.url || '/', notificationId: payload.notificationId || null },
    tag: payload.notificationId ? 'swapstay-' + payload.notificationId : 'swapstay-update',
    renotify: false
  };
  event.waitUntil(self.registration.showNotification(title, options));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  let target;
  try {
    target = new URL(event.notification.data?.url || '/', self.location.origin);
    if (target.origin !== self.location.origin) target = new URL('/', self.location.origin);
  } catch (_) { target = new URL('/', self.location.origin); }
  event.waitUntil((async () => {
    const clientsList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clientsList) {
      if (client.url.startsWith(self.location.origin) && 'focus' in client) {
        await client.focus();
        if ('navigate' in client && client.url !== target.href) await client.navigate(target.href);
        if (event.notification.data?.notificationId) client.postMessage({ type: 'SWAPSTAY_PUSH_OPENED', notificationId: event.notification.data.notificationId });
        return;
      }
    }
    if (self.clients.openWindow) {
      const notificationId = event.notification.data?.notificationId;
      if (notificationId) target.searchParams.set('pushNotificationId', notificationId);
      await self.clients.openWindow(target.href);
    }
  })());
});
