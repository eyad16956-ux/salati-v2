import { json } from "./http.js";
import { checkinNotification, testNotification } from "./notify.js";
import { getVapid, sendPush } from "./vapid-store.js";
import {
  deleteSub,
  endpointId,
  listSubs,
  normalizePrayers,
  normalizeWird,
  readLogState,
  readSub,
  validSubscription,
  writeLogState,
  writeSub,
} from "./subs.js";

const num = (v, fallback) => (Number.isFinite(Number(v)) ? Number(v) : fallback);

function defaults(env) {
  return {
    lat: num(env.DEFAULT_LAT, 30.0444),
    lon: num(env.DEFAULT_LON, 31.2357),
    timezone: env.DEFAULT_TZ || "Africa/Cairo",
    method: num(env.DEFAULT_METHOD, 5),
  };
}

/** GET /api/public/push/vapid — the key the browser subscribes with. */
export async function handleVapidKey(env, cors) {
  const vapid = await getVapid(env);
  return json({ publicKey: vapid.publicKey }, cors);
}

/** POST /api/public/push/subscribe */
export async function handleSubscribe(request, env, cors) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, cors, 400);
  }

  const subscription = body?.subscription;
  if (!validSubscription(subscription)) return json({ error: "invalid subscription" }, cors, 400);

  const base = defaults(env);
  const id = await endpointId(subscription.endpoint);
  const existing = await readSub(env, id);

  const record = {
    endpoint: subscription.endpoint,
    keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth },
    latitude: num(body.latitude, existing?.latitude ?? base.lat),
    longitude: num(body.longitude, existing?.longitude ?? base.lon),
    timezone: typeof body.timezone === "string" && body.timezone ? body.timezone : existing?.timezone || base.timezone,
    calc_method: num(body.calc_method, existing?.calc_method ?? base.method),
    language: body.language === "en" ? "en" : existing?.language || "ar",
    prayers: normalizePrayers(body.prayers ?? existing?.prayers, body.athan_enabled !== false),
    // Kept for parity with the old client payload; the schedule uses `prayers`.
    reminder_minutes: Math.max(0, Math.min(60, num(body.reminder_minutes, existing?.reminder_minutes ?? 0))),
    athan_enabled: body.athan_enabled !== false,
    wird: normalizeWird(body.wird, existing?.wird),
    last_sent: existing?.last_sent || null,
    created_at: existing?.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  await writeSub(env, id, record);
  return json({ ok: true, id }, cors);
}

/** DELETE /api/public/push/subscribe */
export async function handleUnsubscribe(request, env, cors) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, cors, 400);
  }
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
  if (!endpoint) return json({ error: "missing endpoint" }, cors, 400);
  await deleteSub(env, await endpointId(endpoint));
  return json({ ok: true }, cors);
}

/** POST /api/public/push/settings — per-prayer on/off and offset. */
export async function handleSettings(request, env, cors) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, cors, 400);
  }
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
  if (!endpoint) return json({ error: "missing endpoint" }, cors, 400);

  const id = await endpointId(endpoint);
  const existing = await readSub(env, id);
  if (!existing) return json({ error: "not_subscribed" }, cors, 404);

  const next = {
    ...existing,
    prayers: normalizePrayers(body.prayers ?? existing.prayers, true),
    wird: body.wird === undefined ? existing.wird : normalizeWird(body.wird, existing.wird),
    language: body.language === "en" ? "en" : body.language === "ar" ? "ar" : existing.language,
    updated_at: new Date().toISOString(),
  };
  await writeSub(env, id, next);
  return json({ ok: true, prayers: next.prayers, wird: next.wird }, cors);
}

/** POST /api/public/push/test — send one notification now. */
export async function handleTest(request, env, cors) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, cors, 400);
  }
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
  if (!endpoint) return json({ error: "missing endpoint" }, cors, 400);

  const id = await endpointId(endpoint);
  const record = await readSub(env, id);
  if (!record) return json({ error: "not_subscribed" }, cors, 404);

  const vapid = await getVapid(env);
  try {
    const status = await sendPush(
      vapid,
      { endpoint: record.endpoint, keys: record.keys },
      testNotification(env, record.language),
    );
    if (status === 404 || status === 410) {
      await deleteSub(env, id);
      return json({ ok: false, error: "gone" }, cors, 410);
    }
    return json({ ok: status >= 200 && status < 300, status }, cors);
  } catch (err) {
    console.error("[push] test send failed:", String(err?.message || err).slice(0, 200));
    return json({ ok: false, error: "send_failed" }, cors, 500);
  }
}

export { listSubs };

/** التطبيق بيبعت ملخص سجل الصلوات بعد كل تعديل — عشان إشعار «خلصت؟» يتحسب صح. */
export async function handleLogState(request, env, cors) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, cors, 400);
  }
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
  if (!endpoint) return json({ error: "missing endpoint" }, cors, 400);

  const id = await endpointId(endpoint);
  const record = await readSub(env, id);
  if (!record) return json({ error: "not_subscribed" }, cors, 404);

  const state = await writeLogState(env, id, {
    date: body?.date,
    prayers: body?.prayers,
  });
  return json({ ok: true, state }, cors);
}

/** قراءة الملخص — التطبيق بيستخدمها لو سجّل من الإشعار وهو مقفول. */
export async function handleLogStateGet(request, env, cors) {
  const url = new URL(request.url);
  const endpoint = url.searchParams.get("endpoint") || "";
  if (!endpoint) return json({ error: "missing endpoint" }, cors, 400);
  const id = await endpointId(endpoint);
  const state = await readLogState(env, id);
  return json({ ok: true, state }, cors);
}

/** تسجيل صلاة من زرار الإشعار نفسه (السيرفس وركر بينده هنا). */
export async function handleLogPrayer(request, env, cors) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, cors, 400);
  }
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
  const prayer = typeof body?.prayer === "string" ? body.prayer : "";
  const date = typeof body?.date === "string" ? body.date.slice(0, 10) : "";
  if (!endpoint || !prayer) return json({ error: "missing fields" }, cors, 400);

  const id = await endpointId(endpoint);
  const record = await readSub(env, id);
  if (!record) return json({ error: "not_subscribed" }, cors, 404);

  const prev = (await readLogState(env, id)) || { date, prayers: {} };
  const prayers = prev.date === date ? { ...(prev.prayers || {}) } : {};
  prayers[prayer] = true;
  const state = await writeLogState(env, id, { date, prayers });
  return json({ ok: true, state }, cors);
}

/**
 * تجربة إشعار «خلصت <الصلاة>؟» فورًا — محمي بالسر المشترك، بيبعت لكل الأجهزة المشتركة.
 * مثال: POST /api/public/push/test-checkin  {"prayer":"fajr"}  + هيدر x-salati-hook
 */
export async function handleCheckinTest(request, env, cors) {
  const secret = String(env.SUGGESTION_HOOK_SECRET || "");
  const given = request.headers.get("x-salati-hook") || "";
  if (!secret || given !== secret) return json({ error: "unauthorized" }, cors, 401);

  let body = {};
  try {
    body = await request.json();
  } catch {}
  const prayer = typeof body?.prayer === "string" ? body.prayer : "fajr";

  const subs = await listSubs(env);
  if (subs.length === 0) return json({ ok: false, error: "no_subscriptions" }, cors, 404);

  const vapid = await getVapid(env);
  const date = new Date().toISOString().slice(0, 10);
  let sent = 0;
  let failed = 0;
  for (const { id, record } of subs) {
    try {
      const status = await sendPush(
        vapid,
        { endpoint: record.endpoint, keys: record.keys },
        checkinNotification(env, { prayer, dateKey: date, language: record.language }),
      );
      if (status === 404 || status === 410) {
        await deleteSub(env, id);
        failed += 1;
      } else if (status >= 200 && status < 300) {
        sent += 1;
      } else {
        failed += 1;
      }
    } catch (err) {
      console.error("[push] checkin test failed:", String(err?.message || err).slice(0, 160));
      failed += 1;
    }
  }
  return json({ ok: sent > 0, sent, failed, prayer }, cors);
}
