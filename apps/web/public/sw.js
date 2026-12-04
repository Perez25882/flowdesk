// Shows Flowdesk alerts on the phone and opens the page an alert is about.
// Nothing else: no fetch handler and no caching, so the app always loads fresh.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let alert = {};
  try {
    alert = event.data ? event.data.json() : {};
  } catch {
    alert = { body: event.data ? event.data.text() : '' };
  }
  event.waitUntil(self.registration.showNotification(alert.title || 'Flowdesk', {
    body: alert.body || '',
    tag: alert.tag,
    renotify: Boolean(alert.tag),
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    // Only a path inside Flowdesk: an alert must never open another site.
    data: { link: typeof alert.link === 'string' && alert.link.startsWith('/') && !alert.link.startsWith('//') ? alert.link : '/' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.link || '/', self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = windows.find((client) => new URL(client.url).origin === self.location.origin);
    if (open) {
      try {
        await open.focus();
        await open.navigate(url);
        return;
      } catch {
        // A tab this worker does not control cannot be navigated; open a fresh one instead.
      }
    }
    await self.clients.openWindow(url);
  })());
});
