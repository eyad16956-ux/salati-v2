// الإشعارات: على الموبايل لازم تطلع من الـ service worker.
// new Notification() بيرمي "Illegal constructor" على Chrome للأندرويد،
// فبنستخدم registration.showNotification وبنرجع للطريقة القديمة على الديسكتوب.
import { assetUrl } from "./api";

export type NotifyPayload = { title: string; body: string; tag?: string; playAthan?: boolean };

export function notificationsSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function notificationPermission(): NotificationPermission | "unsupported" {
  if (!notificationsSupported()) return "unsupported";
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (!notificationsSupported()) return "unsupported";
  if (Notification.permission !== "default") return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/** إشعار جوه التطبيق — من الـ worker لو موجود، وإلا بالطريقة القديمة. */
export async function notifyNow({ title, body, tag, playAthan }: NotifyPayload): Promise<boolean> {
  if (!notificationsSupported() || Notification.permission !== "granted") return false;
  const options: any = {
    body,
    icon: assetUrl("icon-192.png"),
    badge: assetUrl("badge-96.png"),
    tag: tag || "salati-alert",
    dir: "rtl",
    lang: "ar",
    data: { url: assetUrl(""), playAthan: !!playAthan },
  };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) {
      await reg.showNotification(title, options);
      return true;
    }
  } catch {}
  try {
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

