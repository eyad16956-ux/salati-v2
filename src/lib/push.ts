import { apiUrl } from "./api";
import { fetchVapidPublicKey, urlBase64ToUint8Array } from "./vapid";

// The site is served from a sub-path on GitHub Pages (/salati-v2/), so the
// service worker path and scope have to follow the build base, not the origin.
const BASE = import.meta.env.BASE_URL || "/";
const SW_URL = `${BASE}sw.js`;
const SW_SCOPE = BASE;
const PREFS_KEY = "salah:push-prayers:v1";

export type PrayerKey = "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";
export const PRAYER_KEYS: PrayerKey[] = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

export interface PrayerPref {
  enabled: boolean;
  offset: number; // minutes from the adhan; negative is before
}
export type PrayerPrefs = Record<PrayerKey, PrayerPref>;

export const DEFAULT_PRAYER_PREFS: PrayerPrefs = {
  Fajr: { enabled: true, offset: 0 },
  Dhuhr: { enabled: true, offset: 0 },
  Asr: { enabled: true, offset: 0 },
  Maghrib: { enabled: true, offset: 0 },
  Isha: { enabled: true, offset: 0 },
};

export function pushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function loadPrayerPrefs(): PrayerPrefs {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") as Partial<PrayerPrefs>;
    const out = { ...DEFAULT_PRAYER_PREFS };
    for (const key of PRAYER_KEYS) {
      const v = saved[key];
      if (v && typeof v === "object") {
        out[key] = {
          enabled: typeof v.enabled === "boolean" ? v.enabled : true,
          offset: Number.isFinite(Number(v.offset)) ? Math.max(-120, Math.min(120, Number(v.offset))) : 0,
        };
      }
    }
    return out;
  } catch {
    return { ...DEFAULT_PRAYER_PREFS };
  }
}

export function savePrayerPrefs(prefs: PrayerPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {}
}

export async function ensureServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined") return null;
  if (!("serviceWorker" in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
    await navigator.serviceWorker.ready;
    return reg;
  } catch (e) {
    console.error("SW register failed", e);
    return null;
  }
}

export async function getExistingPushSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
  if (!reg) return null;
  try {
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function subscribeToPush(opts: {
  latitude: number;
  longitude: number;
  calcMethod: number;
  reminderMinutes: number;
  athanEnabled: boolean;
  language: "ar" | "en";
  prayers?: PrayerPrefs;
}): Promise<{ ok: boolean; error?: string }> {
  if (!pushSupported()) return { ok: false, error: "unsupported" };

  const perm =
    Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (perm !== "granted") return { ok: false, error: "permission denied" };

  const reg = await ensureServiceWorker();
  if (!reg) return { ok: false, error: "service worker failed" };

  const publicKey = await fetchVapidPublicKey();
  if (!publicKey) return { ok: false, error: "backend unavailable" };

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey).buffer as ArrayBuffer,
    });
  }

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const body = {
    subscription: sub.toJSON(),
    latitude: opts.latitude,
    longitude: opts.longitude,
    timezone: tz,
    calc_method: opts.calcMethod,
    reminder_minutes: opts.reminderMinutes,
    athan_enabled: opts.athanEnabled,
    language: opts.language,
    prayers: opts.prayers ?? loadPrayerPrefs(),
  };

  const res = await fetch(apiUrl("/api/public/push/subscribe"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
  return { ok: true };
}

export async function updatePushSettings(prefs: PrayerPrefs, language: "ar" | "en"): Promise<boolean> {
  const sub = await getExistingPushSubscription();
  if (!sub) return false;
  try {
    const res = await fetch(apiUrl("/api/public/push/settings"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint: sub.endpoint, prayers: prefs, language }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function unsubscribeFromPush(): Promise<void> {
  const sub = await getExistingPushSubscription();
  if (!sub) return;
  const endpoint = sub.endpoint;
  try {
    await sub.unsubscribe();
  } catch {}
  try {
    await fetch(apiUrl("/api/public/push/subscribe"), {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint }),
    });
  } catch {}
}
