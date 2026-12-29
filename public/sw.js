// Salati Service Worker - handles push notifications when app is closed.
//
// The site is served from a sub-path on GitHub Pages (/salati-v2/), so every
// asset URL is resolved against the registration scope. A leading "/" is
// stripped first: new URL("/icon-192.png", scope) resolves against the origin
// root, which drops the sub-path and 404s.
const VERSION = "v3";

const FALLBACK_ICON = "icon-192.png";
// Android masks `badge` to a monochrome silhouette, so this one is white on
// transparency; the full-colour app icon would render as a solid white square.
const FALLBACK_BADGE = "badge-96.png";

function scoped(path, fallback) {
  const scope = self.registration.scope;
  const value = String(path || "").replace(/^\/+/, "");
  try {
    // Absolute URLs (the worker sends those) pass through unchanged.
    return new URL(value || fallback, scope).href;
  } catch (e) {
    return new URL(fallback, scope).href;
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
    icon: scoped(data.icon, FALLBACK_ICON),
    badge: scoped(data.badge, FALLBACK_BADGE),
    tag: data.tag || "salati-prayer",
    renotify: true,
    requireInteraction: !!data.requireInteraction,
    vibrate: [200, 100, 200, 100, 400],
    dir: "rtl",
    lang: "ar",
    data: { url: scoped(data.url, "."), playAthan: !!data.playAthan },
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
