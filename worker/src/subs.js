import { PRAYERS } from "./prayer.js";

const SUB_PREFIX = "sub:";
/**
 * فهرس الاشتراكات: مصفوفة ids في مفتاح واحد.
 * الـcron بيشتغل كل دقيقة، وlist() على الخطة المجانية ١٠٠٠ عملية في اليوم —
 * يعني list() في كل دقيقة كان بيموت بعد ~١٦ ساعة. بنقرأ الفهرس بـget() واحدة
 * (حدها ١٠٠ ألف قراءة في اليوم)، وبنعمل list() مرة واحدة بس لو الفهرس لسه مش موجود.
 */
const INDEX_KEY = "subs:index";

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

/**
 * تنبيه «وردي» اليومي: {enabled, time:"HH:mm"}. من غير وقت صالح مفيش تنبيه.
 */
export function normalizeWird(input, fallback = { enabled: false, time: null }) {
  const v = input && typeof input === "object" ? input : null;
  if (!v) return fallback;
  const raw = typeof v.time === "string" ? v.time.trim() : "";
  const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(raw) ? raw : fallback.time || null;
  return { enabled: v.enabled !== false && !!time, time };
}

/* ----------------------------- فهرس الاشتراكات ----------------------------- */

async function readIndex(env) {
  try {
    const raw = await env.SALATI_KV.get(INDEX_KEY, "json");
    return Array.isArray(raw) ? raw.filter((x) => typeof x === "string" && x) : null;
  } catch {
    return null;
  }
}

async function writeIndex(env, ids) {
  await env.SALATI_KV.put(INDEX_KEY, JSON.stringify([...new Set(ids)]));
}

/** Migration: list() مرة واحدة لبناء الفهرس، وبعد كده get() بس. */
async function buildIndex(env) {
  const ids = [];
  let cursor;
  do {
    const page = await env.SALATI_KV.list({ prefix: SUB_PREFIX, cursor });
    for (const key of page.keys) ids.push(key.name.slice(SUB_PREFIX.length));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  await writeIndex(env, ids);
  return [...new Set(ids)];
}

/** ids الاشتراكات — من الفهرس، وبيتبني مرة واحدة لو مش موجود. */
export async function listSubIds(env) {
  const hit = await readIndex(env);
  if (hit) return hit;
  return buildIndex(env);
}

/** عدد الاشتراكات للـ/health — قراءة واحدة، من غير list(). */
export async function countSubs(env) {
  const ids = await readIndex(env);
  return ids ? ids.length : 0;
}

export async function readSub(env, id) {
  return env.SALATI_KV.get(SUB_PREFIX + id, "json");
}

export async function writeSub(env, id, record) {
  await env.SALATI_KV.put(SUB_PREFIX + id, JSON.stringify(record));
  const ids = await readIndex(env);
  if (!ids) {
    // أول اشتراك قبل أي cron: بنبني الفهرس مرة واحدة (list واحدة) وخلاص
    await buildIndex(env);
    return;
  }
  if (!ids.includes(id)) await writeIndex(env, [...ids, id]);
}

export async function deleteSub(env, id) {
  await env.SALATI_KV.delete(SUB_PREFIX + id);
  const ids = await readIndex(env);
  if (ids && ids.includes(id)) await writeIndex(env, ids.filter((x) => x !== id));
}

/**
 * كل الاشتراكات: قراءة الفهرس + قراية لكل اشتراك. مفيش list() خالص بعد أول مرة.
 * الـids اللي سجلها اتمسح بيتشالوا من الفهرس لوحدهم.
 */
export async function listSubs(env) {
  const ids = await listSubIds(env);
  const out = [];
  const stale = [];
  for (const id of ids) {
    let record = null;
    try {
      record = await env.SALATI_KV.get(SUB_PREFIX + id, "json");
    } catch {
      record = null;
    }
    if (!record) {
      stale.push(id);
      continue;
    }
    if (record.endpoint && record.keys?.p256dh && record.keys?.auth) out.push({ id, record });
    else stale.push(id);
  }
  if (stale.length) {
    const keep = ids.filter((id) => !stale.includes(id));
    try {
      await writeIndex(env, keep);
    } catch {
      /* الفهرس هيتنضف في الدورة الجاية */
    }
  }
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

/** ملخص سجل الصلوات لجهاز واحد — عشان الكرون يعرف الصلاة اتسجلت ولا لأ. */
const LOG_PREFIX = "log:";

export async function readLogState(env, id) {
  try {
    const raw = await env.SALATI_KV.get(LOG_PREFIX + id, "json");
    return raw && typeof raw === "object" ? raw : null;
  } catch {
    return null;
  }
}

export async function writeLogState(env, id, state) {
  const clean = {
    date: String(state?.date || "").slice(0, 10),
    prayers: state?.prayers && typeof state.prayers === "object" ? state.prayers : {},
    updated_at: new Date().toISOString(),
  };
  await env.SALATI_KV.put(LOG_PREFIX + id, JSON.stringify(clean), {
    expirationTtl: 60 * 60 * 24 * 10,
  });
  return clean;
}
