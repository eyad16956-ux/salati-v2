// Salati Service Worker - handles push notifications when app is closed
// The site is served from a sub-path on GitHub Pages, so every asset URL is
// resolved against the registration scope instead of the origin root.
const VERSION = "v2";

function scoped(path) {
  try {
    return new URL(path || ".", self.registration.scope).href;
  } catch (e) {
    return self.registration.scope;
  }
}

self.addEventListener("install", (e) => {
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { title: "صلاتك", body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "صلاتك";
  const options = {
    body: data.body || "حان وقت الصلاة",
    icon: data.icon ? scoped(data.icon) : scoped("icon-192.png"),
    badge: scoped("icon-192.png"),
    tag: data.tag || "salati-prayer",
    renotify: true,
    requireInteraction: !!data.requireInteraction,
    vibrate: [200, 100, 200, 100, 400],
    dir: "rtl",
    lang: "ar",
    data: { url: scoped(data.url || "."), playAthan: !!data.playAthan },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || self.registration.scope;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const c of clients) {
        if ("focus" in c) return c.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    })
  );
});

self.addEventListener("pushsubscriptionchange", (event) => {
  // best-effort: the app re-subscribes on next open
});
