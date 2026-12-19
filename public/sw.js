/* Kauchy service worker: shows web push notifications and opens the right page on tap. */

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { title: 'Kauchy', body: event.data ? event.data.text() : '' };
  }

  const title = data.title || 'Kauchy';
  const options = {
    body: data.body || '',
    icon: '/icon-192.png',
    badge: '/badge-96.png',
    // Same type + link replaces the older notification instead of stacking.
    tag: data.type && data.link ? `${data.type}:${data.link}` : undefined,
    renotify: Boolean(data.type && data.link),
    data: { link: data.link || '/notifications', id: data.id || null },
  };

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      // If Kauchy is open and in front, the in-app bell already shows it.
      const visible = clients.some((c) => c.visibilityState === 'visible' && c.focused);
      if (visible) return undefined;
      return self.registration.showNotification(title, options);
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || '/notifications';
  const url = new URL(link, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clients) => {
      const same = clients.find((c) => new URL(c.url).origin === self.location.origin);
      if (same) {
        await same.focus();
        if ('navigate' in same) return same.navigate(url);
        return undefined;
      }
      return self.clients.openWindow(url);
    })
  );
});
