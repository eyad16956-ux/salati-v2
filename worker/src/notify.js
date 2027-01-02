import { LABELS } from "./prayer.js";

/**
 * Every push is built here, so the test notification and a real prayer push
 * carry the same shape: the app name (or the prayer) as the title, one short
 * line of body, absolute icon and badge URLs, and a tap that lands in the app.
 *
 * The app is served from a sub-path on GitHub Pages, so the URLs have to be
 * absolute. A root-relative "/icon-192.png" resolves against the origin root
 * (https://eyad16956-ux.github.io/icon-192.png), which is a 404.
 */
const DEFAULT_APP_BASE = "https://eyad16956-ux.github.io/salati-v2/";

const ICON = "icon-192.png";
// Android draws `badge` as a monochrome mask, so it must be a white silhouette
// on transparency; a full-colour icon comes out as a solid white square.
const BADGE = "badge-96.png";

export function appBase(env) {
  const raw = String(env?.APP_BASE_URL || DEFAULT_APP_BASE);
  return raw.replace(/\/+$/, "") + "/";
}

export function appUrl(env, path) {
  return appBase(env) + String(path || "").replace(/^\/+/, "");
}

function shell(env, { tag, language }) {
  const ar = language !== "en";
  return {
    tag,
    icon: appUrl(env, ICON),
    badge: appUrl(env, BADGE),
    url: appBase(env),
    dir: ar ? "rtl" : "ltr",
    lang: ar ? "ar" : "en",
  };
}

/** The "send a test notification" push. */
export function testNotification(env, language) {
  const ar = language !== "en";
  return {
    title: ar ? "صلاتك" : "Salati",
    body: ar ? "الإشعارات تعمل بنجاح 🤍" : "Notifications are working 🤍",
    ...shell(env, { tag: "salati-test", language }),
  };
}

/** تنبيه «وردي» اليومي — بيفتح المصحف على طول. */
export function wirdNotification(env, { language }) {
  const ar = language !== "en";
  return {
    title: ar ? "وردك النهاردة 📖" : "Your daily wird 📖",
    body: ar ? "افتح المصحف واقرا وردك — ثواب عندك 🤍" : "Open the Mushaf and read your portion 🤍",
    url: appUrl(env, "mushaf"),
    ...shell(env, { tag: "salati-wird", language }),
  };
}

/** The cron push for a prayer, at the adhan or at its reminder offset. */
export function prayerNotification(env, { prayer, offset = 0, language }) {
  const ar = language !== "en";
  const label = (ar ? LABELS.ar : LABELS.en)[prayer] || prayer;
  const shift = Number(offset) || 0;
  const mins = Math.abs(shift);

  let title;
  let body;
  if (ar) {
    if (mins === 0) {
      title = `حان الآن وقت صلاة ${label}`;
      body = "حيّ على الصلاة 🤍";
    } else if (shift < 0) {
      title = `باقي ${mins} دقيقة على أذان ${label}`;
      body = "استعد للصلاة 🤍";
    } else {
      title = `تذكير بصلاة ${label}`;
      body = "حان وقت الصلاة 🤍";
    }
  } else if (mins === 0) {
    title = `Time for ${label}`;
    body = "Hayya 'ala salah 🤍";
  } else if (shift < 0) {
    title = `${mins} min until ${label} adhan`;
    body = "Get ready for prayer 🤍";
  } else {
    title = `Reminder for ${label}`;
    body = "It's time to pray 🤍";
  }

  return {
    title,
    body,
    playAthan: shift === 0,
    requireInteraction: true,
    ...shell(env, { tag: `salati-${prayer}`, language }),
  };
}

/** إشعار «خلصت <الصلاة>؟» بعد الصلاة بربع ساعة — فيه زرار تسجيل مباشر. */
export function checkinNotification(env, { prayer, dateKey, language }) {
  const ar = language !== "en";
  const label = (ar ? LABELS.ar : LABELS.en)[prayer] || prayer;
  return {
    title: ar ? "صلاتك" : "Salati",
    body: ar ? `خلصت ${label}؟` : `Did you pray ${label}?`,
    tag: `salati-checkin-${prayer}-${dateKey || ""}`,
    actions: ar
      ? [{ action: "done", title: "صليت ✅" }, { action: "later", title: "لسه" }]
      : [{ action: "done", title: "I prayed ✅" }, { action: "later", title: "Not yet" }],
    data: { prayer, date: dateKey || "", checkin: true },
    ...shell(env, { tag: `salati-checkin-${prayer}`, language }),
    url: appUrl(env, `?tab=tracker&prayer=${prayer}`),
  };
}
