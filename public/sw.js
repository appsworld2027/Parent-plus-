// Parent Plus service worker: shows coach alerts pushed to this browser and opens the Parent app when tapped.
// Content-free by construction (src/contracts/notificationPayload.ts): whatever a push carries, the notification shows only these fixed values.
self.addEventListener('push', event => {
  event.waitUntil(self.registration.showNotification('Parent Plus', { body: 'New update from your coach', data: { url: '/parent' } }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/parent';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) return c.focus();
    return self.clients.openWindow(url);
  }));
});
