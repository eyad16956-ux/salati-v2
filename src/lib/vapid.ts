// Public VAPID key (safe to expose to clients)
export const VAPID_PUBLIC_KEY =
  "BHpLxoSIXtrZD7UiJpFXiZsWOsVz_BraPVcUi8bKA5wGvNouLkLkfWuLo5VogfeSdliW_c49pR3mhd81NbfVrp4";

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const out = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) out[i] = rawData.charCodeAt(i);
  return out;
}