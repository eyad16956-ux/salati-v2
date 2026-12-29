import { PRAYERS } from "./prayer.js";

const SUB_PREFIX = "sub:";

/** Stable id from the endpoint, so re-subscribing overwrites the same record. */
export async function endpointId(endpoint) {
  const bytes = new TextEncoder().encode(endpoint);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 40);
}

const clampInt = (v, min, max) => {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return 0;
  return Math.min(max, Math.max(min, n));
};

/** Every prayer gets {enabled, offset}; offset is minutes from the adhan. */
export function normalizePrayers(input, fallbackEnabled = true) {
  const out = {};
  for (const p of PRAYERS) {
    const v = input?.[p] || {};
    out[p] = {
      enabled: typeof v.enabled === "boolean" ? v.enabled : fallbackEnabled,
      offset: clampInt(v.offset ?? v.offsetMinutes ?? 0, -120, 120),
    };
  }
  return out;
}

export async function readSub(env, id) {
  return env.SALATI_KV.get(SUB_PREFIX + id, "json");
}

export async function writeSub(env, id, record) {
  await env.SALATI_KV.put(SUB_PREFIX + id, JSON.stringify(record));
}

export async function deleteSub(env, id) {
  await env.SALATI_KV.delete(SUB_PREFIX + id);
}

export async function listSubs(env) {
  const out = [];
  let cursor;
  do {
    const page = await env.SALATI_KV.list({ prefix: SUB_PREFIX, cursor });
    for (const key of page.keys) {
      const record = await env.SALATI_KV.get(key.name, "json");
      if (record && record.endpoint && record.keys?.p256dh && record.keys?.auth) {
        out.push({ id: key.name.slice(SUB_PREFIX.length), record });
      }
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return out;
}

export function validSubscription(sub) {
  return Boolean(
    sub &&
      typeof sub.endpoint === "string" &&
      sub.endpoint.startsWith("https://") &&
      typeof sub.keys?.p256dh === "string" &&
      typeof sub.keys?.auth === "string",
  );
}
