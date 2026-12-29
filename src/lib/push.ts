import { apiUrl } from "./api";
import { urlBase64ToUint8Array } from "./vapid";

// المفتاح العام لـ VAPID (آمن إنه يكون في التطبيق). الخاص في Supabase Secrets.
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

  // المفتاح العام مش سر — سايب في الكود عشان المتصفح يعرف يسجّل الاشتراك
  const publicKey = VAPID_PUBLIC_KEY;

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey).buffer as ArrayBuffer,
    });
  }

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Cairo";
  const { supabase } = await import("@/integrations/supabase/client");
  const { data: session } = await supabase.auth.getSession();
  const uid = session.session?.user.id ?? null;
  if (!uid) return { ok: false, error: "not signed in" };

  const json: any = sub.toJSON();
  const row = {
    user_id: uid,
    endpoint: json.endpoint,
    p256dh: json.keys?.p256dh ?? "",
    auth: json.keys?.auth ?? "",
    timezone: tz,
    latitude: opts.latitude,
    longitude: opts.longitude,
    calc_method: opts.calcMethod,
    reminder_minutes: opts.reminderMinutes,
    athan_enabled: opts.athanEnabled,
    language: opts.language,
    prefs: opts.prayers ?? loadPrayerPrefs(),
    updated_at: new Date().toISOString(),
  };
  const { error } = await (supabase as any)
    .from("push_subscriptions")
    .upsert(row, { onConflict: "endpoint" });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function updatePushSettings(prefs: PrayerPrefs, language: "ar" | "en"): Promise<boolean> {
  const sub = await getExistingPushSubscription();
  if (!sub) return false;
  try {
    const { supabase } = await import("@/integrations/supabase/client");
    const { error } = await (supabase as any)
      .from("push_subscriptions")
      .update({ prefs, language, updated_at: new Date().toISOString() })
      .eq("endpoint", sub.endpoint);
    return !error;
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
    const { supabase } = await import("@/integrations/supabase/client");
    await (supabase as any).from("push_subscriptions").delete().eq("endpoint", endpoint);
  } catch {}
}
