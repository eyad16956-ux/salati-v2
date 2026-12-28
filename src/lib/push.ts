import { VAPID_PUBLIC_KEY, urlBase64ToUint8Array } from "./vapid";

const SW_URL = "/sw.js";

export async function ensureServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined") return null;
  if (!("serviceWorker" in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.register(SW_URL, { scope: "/" });
    await navigator.serviceWorker.ready;
    return reg;
  } catch (e) {
    console.error("SW register failed", e);
    return null;
  }
}

export async function getExistingPushSubscription(): Promise<PushSubscription | null> {
  const reg = await ensureServiceWorker();
  if (!reg) return null;
  return await reg.pushManager.getSubscription();
}

export async function subscribeToPush(opts: {
  latitude: number;
  longitude: number;
  calcMethod: number;
  reminderMinutes: number;
  athanEnabled: boolean;
  language: "ar" | "en";
}): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === "undefined") return { ok: false, error: "no-window" };
  if (!("Notification" in window)) return { ok: false, error: "notifications not supported" };
  if (!("PushManager" in window)) return { ok: false, error: "push not supported" };

  const perm = Notification.permission === "granted"
    ? "granted"
    : await Notification.requestPermission();
  if (perm !== "granted") return { ok: false, error: "permission denied" };

  const reg = await ensureServiceWorker();
  if (!reg) return { ok: false, error: "service worker failed" };

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY).buffer as ArrayBuffer,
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
  };
  const res = await fetch("/api/public/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
  return { ok: true };
}

export async function unsubscribeFromPush(): Promise<void> {
  const sub = await getExistingPushSubscription();
  if (!sub) return;
  const endpoint = sub.endpoint;
  try { await sub.unsubscribe(); } catch {}
  try {
    await fetch("/api/public/push/subscribe", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint }),
    });
  } catch {}
}