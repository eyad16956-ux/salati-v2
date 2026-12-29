import { Capacitor } from "@capacitor/core";
import { fetchTimes, PRAYER_NAMES, PRAYER_LABELS, parseHM, type CalcMethodId } from "./prayer";
import { getSavedLocation, getSettings } from "./storage";

export function isNativeApp() {
  return Capacitor.isNativePlatform();
}

/** Schedules athan + reminders on-device for the next 7 days (works when app is closed). */
export async function scheduleNativeAthan(opts: {
  lat: number; lon: number; method: CalcMethodId;
  reminderMinutes: number; athan: boolean; lang: "ar" | "en";
}) {
  if (!isNativeApp()) return;
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  const perm = await LocalNotifications.requestPermissions();
  if (perm.display !== "granted") return;

  if (Capacitor.getPlatform() === "android") {
    await LocalNotifications.createChannel({
      id: "athan", name: "Athan", importance: 5, sound: "athan.mp3", vibration: true, visibility: 1,
    }).catch(() => {});
    await LocalNotifications.createChannel({
      id: "reminder", name: "Reminders", importance: 4, vibration: true,
    }).catch(() => {});
  }

  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) {
    await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
  }

  const now = Date.now();
  const list: any[] = [];
  for (let d = 0; d < 7; d++) {
    const date = new Date(); date.setDate(date.getDate() + d);
    let times;
    try { times = await fetchTimes(opts.lat, opts.lon, date, opts.method); } catch { continue; }
    PRAYER_NAMES.forEach((p, i) => {
      const { h, m } = parseHM(times[p]);
      const at = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m);
      const label = PRAYER_LABELS[p][opts.lang];
      const base = d * 100 + i * 10;
      if (opts.athan && at.getTime() > now) {
        list.push({
          id: base + 1, channelId: "athan", sound: "athan.mp3",
          title: opts.lang === "ar" ? `حان وقت ${label}` : `Time for ${label}`,
          body: opts.lang === "ar" ? "حيّ على الصلاة" : "Hayya 'ala salah",
          schedule: { at, allowWhileIdle: true },
        });
      }
      const rAt = new Date(at.getTime() - opts.reminderMinutes * 60000);
      if (opts.reminderMinutes > 0 && rAt.getTime() > now) {
        list.push({
          id: base + 2, channelId: "reminder",
          title: opts.lang === "ar" ? `${label} بعد ${opts.reminderMinutes} دقيقة` : `${label} in ${opts.reminderMinutes} min`,
          body: opts.lang === "ar" ? "استعد للصلاة" : "Get ready",
          schedule: { at: rAt, allowWhileIdle: true },
        });
      }
    });
  }
  if (list.length) await LocalNotifications.schedule({ notifications: list });
}

const SCHEDULE_META = "salah:native-athan:v1";

/**
 * بيتأكد إن الأذان مجدول على الجهاز: أول تشغيل، وبعد كل فتح للتطبيق،
 * وبعد تغيير التوقيت أو تغيير الإعدادات. الجدولة بتغطي ٧ أيام.
 */
export async function ensureNativeAthan() {
  if (!isNativeApp()) return;
  try {
    const settings = getSettings();
    const loc = getSavedLocation();
    if (!loc) return;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const day = new Date().toISOString().slice(0, 10);
    let meta: any = {};
    try { meta = JSON.parse(localStorage.getItem(SCHEDULE_META) || "{}"); } catch {}
    const same = meta.tz === tz && meta.day === day &&
      meta.method === settings.method && meta.athan === settings.athanSound &&
      meta.reminder === settings.reminderMinutes && meta.lang === settings.lang;
    if (same) return;
    await scheduleNativeAthan({
      lat: loc.lat, lon: loc.lon, method: settings.method,
      reminderMinutes: settings.reminderMinutes, athan: settings.athanSound, lang: settings.lang,
    });
    try {
      localStorage.setItem(SCHEDULE_META, JSON.stringify({
        tz, day, method: settings.method, athan: settings.athanSound,
        reminder: settings.reminderMinutes, lang: settings.lang,
      }));
    } catch {}
  } catch {
    /* الجدولة هتحاول تاني عند الفتح الجاي */
  }
}
