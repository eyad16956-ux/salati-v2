import { apiUrl } from "./api";

// Legacy public key from the old server setup. Its private half is gone, so the
// app asks the worker for the live key instead (see fetchVapidPublicKey).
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

/** The worker generates the VAPID pair on first use and keeps it in KV. */
export async function fetchVapidPublicKey(): Promise<string | null> {
  try {
    const res = await fetch(apiUrl("/api/public/push/vapid"), { headers: { accept: "application/json" } });
    if (!res.ok) return null;
    const body = (await res.json()) as { publicKey?: unknown };
    const key = typeof body?.publicKey === "string" ? body.publicKey : "";
    return key.length > 40 ? key : null;
  } catch {
    return null;
  }
}
