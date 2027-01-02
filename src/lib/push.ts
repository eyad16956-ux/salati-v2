import { apiUrl } from "./api";
import { fetchVapidPublicKey, urlBase64ToUint8Array } from "./vapid";

// Legacy key from the old server setup; its private half is gone. The app asks
// the worker for the live key (fetchVapidPublicKey) and only falls back here if
// that request fails.
export const VAPID_PUBLIC_KEY =
  "BHpLxoSIXtrZD7UiJpFXiZsWOsVz_BraPVcUi8bKA5wGvNouLkLkfWuLo5VogfeSdliW_c49pR3mhd81NbfVrp4";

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

const PUSH_TIMEOUT_MS = 15000;

/** POST/DELETE JSON to the push worker with a timeout. Never throws. */
async function pushRequest(path: string, body: unknown, method: "POST" | "DELETE" = "POST") {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), PUSH_TIMEOUT_MS);
  try {
    const res = await fetch(apiUrl(path), {
      method,
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    let json: any = null;
    try {
      json = await res.json();
    } catch {}
    return { ok: res.ok, status: res.status, json };
  } catch {
    return { ok: false, status: 0, json: null };
  } finally {
    clearTimeout(timer);
  }
}

export interface WirdReminder {
  enabled: boolean;
  time: string | null;
}

export async function subscribeToPush(opts: {
  latitude: number;
  longitude: number;
  calcMethod: number;
  reminderMinutes: number;
  athanEnabled: boolean;
  language: "ar" | "en";
  prayers?: PrayerPrefs;
  /** تنبيه «وردي» اليومي — بيتبعت للسيرفر عشان يوصل والتطبيق مقفول */
  wird?: WirdReminder;
}): Promise<{ ok: boolean; error?: string }> {
  if (!pushSupported()) return { ok: false, error: "unsupported" };

  const perm =
    Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (perm !== "granted") return { ok: false, error: "permission denied" };

  const reg = await ensureServiceWorker();
  if (!reg) return { ok: false, error: "service worker failed" };

  // The worker owns the VAPID pair (generated once, kept in its KV), so the
  // key has to come from there or the push service rejects the subscription.
  const publicKey = await fetchVapidPublicKey();
  if (!publicKey) return { ok: false, error: "push server unreachable" };

  let sub = await reg.pushManager.getSubscription();
  // A subscription made with a different VAPID key can never be delivered to,
  // so it is dropped and remade.
  if (sub) {
    const current = sub.options?.applicationServerKey;
    if (current) {
      const a = new Uint8Array(current as ArrayBuffer);
      const b = urlBase64ToUint8Array(publicKey);
      const same = a.length === b.length && a.every((v, i) => v === b[i]);
      if (!same) {
        try {
          await sub.unsubscribe();
        } catch {}
        sub = null;
      }
    }
  }
  if (!sub) {
    try {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey).buffer as ArrayBuffer,
      });
    } catch (e) {
      return { ok: false, error: "subscribe failed" };
    }
  }

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Cairo";
  const r = await pushRequest("/api/public/push/subscribe", {
    subscription: sub.toJSON(),
    latitude: opts.latitude,
    longitude: opts.longitude,
    timezone: tz,
    calc_method: opts.calcMethod,
    reminder_minutes: opts.reminderMinutes,
    athan_enabled: opts.athanEnabled,
    language: opts.language,
    prayers: opts.prayers ?? loadPrayerPrefs(),
    wird: opts.wird ?? { enabled: false, time: null },
  });
  if (!r.ok) return { ok: false, error: r.json?.error || "server error" };
  return { ok: true };
}

export async function updatePushSettings(prefs: PrayerPrefs, language: "ar" | "en"): Promise<boolean> {
  const sub = await getExistingPushSubscription();
  if (!sub) return false;
  const r = await pushRequest("/api/public/push/settings", {
    endpoint: sub.endpoint,
    prayers: prefs,
    language,
  });
  return r.ok;
}

/**
 * بيحدّث تنبيه «وردي» على السيرفر (وقت + تشغيل/إيقاف) من غير ما يلمس الصلوات.
 * بيرجع false لو مفيش اشتراك push — ساعتها التنبيه بيشتغل جوه التطبيق بس.
 */
export async function updateWirdReminder(wird: WirdReminder): Promise<boolean> {
  const sub = await getExistingPushSubscription();
  if (!sub) return false;
  const r = await pushRequest("/api/public/push/settings", {
    endpoint: sub.endpoint,
    wird,
  });
  return r.ok;
}

export async function unsubscribeFromPush(): Promise<void> {
  const sub = await getExistingPushSubscription();
  if (!sub) return;
  const endpoint = sub.endpoint;
  try {
    await sub.unsubscribe();
  } catch {}
  await pushRequest("/api/public/push/unsubscribe", { endpoint }, "DELETE");
  await pushRequest("/api/public/push/subscribe", { endpoint }, "DELETE");
}

/** Ask the worker to send one real push, so the test proves the whole path. */
export async function sendTestPush(): Promise<{ ok: boolean; error?: string }> {
  const sub = await getExistingPushSubscription();
  if (!sub) return { ok: false, error: "not subscribed" };
  const r = await pushRequest("/api/public/push/test", { endpoint: sub.endpoint });
  if (r.ok && r.json?.ok) return { ok: true };
  return { ok: false, error: r.json?.error || "send failed" };
}

/**
 * ملخص سجل الصلوات للوركر: عشان إشعار «خلصت <الصلاة>؟» ميبعتش لصلاة مسجّلة.
 * بيتبعت عند كل تعديل بس، ومش بيرجع أي حاجة مهمة للتطبيق.
 */
export async function sendLogState(log: Record<string, Record<string, boolean>>): Promise<void> {
  try {
    const sub = await getExistingPushSubscription();
    if (!sub) return;
    // دايمًا حالة «النهاردة» — الكرون بيسأل عن صلاة النهاردة بس.
    const d = new Date();
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const prayers = log?.[date] || {};
    await pushRequest("/api/public/push/log-state", { endpoint: sub.endpoint, date, prayers });
  } catch {}
}

/** الصلوات اللي اتسجلت من الإشعار وهو مقفول — بنقراها ونضمّها للسجل المحلي. */
export async function pullLoggedPrayers(): Promise<Record<string, Record<string, boolean>>> {
  try {
    const sub = await getExistingPushSubscription();
    if (!sub) return {};
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), PUSH_TIMEOUT_MS);
    const res = await fetch(
      apiUrl(`/api/public/push/log-state?endpoint=${encodeURIComponent(sub.endpoint)}`),
      { headers: { accept: "application/json" }, signal: ctrl.signal },
    );
    clearTimeout(timer);
    const data = await res.json().catch(() => null);
    const state = data?.state;
    if (!state?.date || !state?.prayers) return {};
    return { [state.date]: state.prayers };
  } catch {
    return {};
  }
}
