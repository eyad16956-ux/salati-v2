// Salati Service Worker — بيخلي التطبيق يفتح من غير نت، وبيستقبل إشعارات Push.
//
// الموقع على GitHub Pages تحت مسار فرعي (/salati-v2/)، فكل رابط بيتحسب
// بالنسبة لـ scope التسجيل.
const VERSION = "v45";
const SHELL_CACHE = `salati-shell-${VERSION}`;
const ASSET_CACHE = `salati-assets-${VERSION}`;

const FALLBACK_ICON = "icon-192.png";
const FALLBACK_BADGE = "badge-96.png";

function scoped(path, fallback) {
  const scope = self.registration.scope;
  const value = String(path || "").replace(/^\/+/, "");
  try {
    return new URL(value || fallback, scope).href;
  } catch (e) {
    return new URL(fallback, scope).href;
  }
}

// القشرة + الأذان: بيتحفظوا أول تثبيت عشان التطبيق يفتح أوفلاين.
const CORE = [
  "",
  "index.html",
  "manifest.json",
  "icon-192.png",
  "badge-96.png",
  "fonts/amiri-quran.woff2",
  "fonts/uthmanic-hafs.woff2",
  // ملاحظة (v38): athan.mp3 (6 ميجا) وmushaf-footer.webp (243 كيلو) وicon-512/192-maskable
  // اتشالوا من التحميل المبدئي — الصوت بيتحفظ في الكاش أول ما يتشغّل (المعالج العام بيعمل ده)،
  // والصورة الزخرفية مش محتاجة أوفلاين. قبل كده كان أول تشغيل بينزّل ~6.7 ميجا في الخلفية.
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      await Promise.all(
        CORE.map(async (p) => {
          try {
            const res = await fetch(scoped(p, "index.html"), { cache: "reload" });
            if (res.ok) await cache.put(scoped(p, "index.html"), res.clone());
          } catch (e) {
            /* الملف مش موجود دلوقتي — الكاش وقت الاستخدام هيملاه */
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k !== SHELL_CACHE && k !== ASSET_CACHE).map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // فتح صفحة: من الشبكة، ولو مفيش نت أو رجع 404 (مسار عميق على Pages) نستخدم القشرة
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          if (res && res.ok) {
            // صفحات ثابتة برّه التطبيق (زي /hadiya/) ممنوع تتحفظ كقشرة،
            // وإلا التطبيق ممكن يفتح على صفحة الهدية أوفلاين.
            if (!/\/hadiya(\/|$)/.test(url.pathname)) {
              const cache = await caches.open(SHELL_CACHE);
              cache.put(scoped("index.html", "index.html"), res.clone());
            }
            return res;
          }
        } catch (e) {}
        const cache = await caches.open(SHELL_CACHE);
        return (await cache.match(scoped("index.html", "index.html"))) ||
          (await cache.match(scoped("", "index.html"))) ||
          new Response("", { status: 503 });
      })(),
    );
    return;
  }

  // صور صفحات المصحف: ثابتة، بتتحفظ أول ما تتفتح وبتتخدم من الكاش بعد كده
  if (/\/mushaf-pages\/\d{3}\.webp$/.test(url.pathname)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(ASSET_CACHE);
        const hit = await cache.match(req);
        if (hit) return hit;
        try {
          const res = await fetch(req);
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        } catch (e) {
          return new Response("", { status: 504 });
        }
      })(),
    );
    return;
  }

  // الملفات: من الكاش فورًا وبنحدّثها في الخلفية
  event.respondWith(
    (async () => {
      const cache = await caches.open(ASSET_CACHE);
      const hit = await cache.match(req);
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => null);
      return hit || (await network) || new Response("", { status: 504 });
    })(),
  );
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
    }),
  );
});

self.addEventListener("pushsubscriptionchange", () => {
  // التطبيق بيعيد التسجيل عند أول فتح
});
