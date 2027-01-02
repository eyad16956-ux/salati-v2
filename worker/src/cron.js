import { getVapid, sendPush } from "./vapid-store.js";
import { checkinNotification, prayerNotification, wirdNotification } from "./notify.js";
import { PRAYERS, getMonthTimings, localParts, toHM, toMinutes } from "./prayer.js";
import { deleteSub, listSubs, readLogState, writeSub } from "./subs.js";

// A cron tick can land a few seconds late, so a prayer counts as "now" for a
// short grace window. The per-prayer sent marker keeps that from double sending.
const GRACE_MINUTES = 3;
// إشعار «خلصت <الصلاة>؟» بعد الصلاة بربع ساعة، بنافذة سماح زي الأذان.
const CHECKIN_DELAY_MINUTES = 15;

async function processSub(env, vapid, id, record, now) {
  const timezone = record.timezone || env.DEFAULT_TZ || "Africa/Cairo";
  const local = localParts(now, timezone);

  const month = await getMonthTimings(env, {
    lat: record.latitude,
    lon: record.longitude,
    method: record.calc_method,
    year: local.year,
    month: local.month,
  });
  if (!month) return null;

  const timings = month[local.dateKey];
  if (!timings) return null;

  const sent = record.last_sent && record.last_sent.dateKey === local.dateKey ? { ...record.last_sent.prayers } : {};
  const newlySent = [];
  let changed = false;
  let sentWirdAt = null;

  for (const prayer of PRAYERS) {
    const cfg = record.prayers?.[prayer] || { enabled: true, offset: 0 };
    if (!cfg.enabled) continue;
    if (sent[prayer]) continue;

    const base = toMinutes(timings[prayer]);
    if (base === null) continue;

    const target = base + (Number(cfg.offset) || 0);
    const delta = local.minutesOfDay - target;
    if (delta < 0 || delta >= GRACE_MINUTES) continue;

    try {
      const status = await sendPush(
        vapid,
        { endpoint: record.endpoint, keys: record.keys },
        prayerNotification(env, {
          prayer,
          offset: Number(cfg.offset) || 0,
          language: record.language,
        }),
      );
      if (status === 404 || status === 410) {
        await deleteSub(env, id);
        return { removed: true, prayer };
      }
      sent[prayer] = { at: toHM(target), status };
      newlySent.push(prayer);
      changed = true;
    } catch (err) {
      console.error(`[cron] push failed for ${prayer}:`, String(err?.message || err).slice(0, 200));
    }
  }

  // إشعار «خلصت <الصلاة>؟» — مرة واحدة لكل صلاة في اليوم، وبس لو مش مسجّلة.
  const checkinSent =
    record.last_checkin && record.last_checkin.dateKey === local.dateKey
      ? { ...record.last_checkin.prayers }
      : {};
  const logState = await readLogState(env, id);
  const loggedToday =
    logState && logState.date === local.dateKey ? logState.prayers || {} : {};

  for (const prayer of PRAYERS) {
    const cfg = record.prayers?.[prayer] || { enabled: true, offset: 0 };
    if (!cfg.enabled) continue;
    if (checkinSent[prayer]) continue;
    if (loggedToday[prayer]) continue;

    const base = toMinutes(timings[prayer]);
    if (base === null) continue;

    const target = base + (Number(cfg.offset) || 0) + CHECKIN_DELAY_MINUTES;
    const delta = local.minutesOfDay - target;
    if (delta < 0 || delta >= GRACE_MINUTES) continue;

    try {
      const status = await sendPush(
        vapid,
        { endpoint: record.endpoint, keys: record.keys },
        checkinNotification(env, { prayer, dateKey: local.dateKey, language: record.language }),
      );
      if (status === 404 || status === 410) {
        await deleteSub(env, id);
        return { removed: true, checkin: prayer };
      }
      checkinSent[prayer] = { at: toHM(target), status };
      newlySent.push(`checkin:${prayer}`);
      changed = true;
    } catch (err) {
      console.error(`[cron] check-in push failed for ${prayer}:`, String(err?.message || err).slice(0, 200));
    }
  }

  // تنبيه «وردي» اليومي في الوقت اللي اختاره
  const wird = record.wird;
  if (wird?.enabled && wird.time) {
    const target = toMinutes(wird.time);
    const delta = target === null ? -1 : local.minutesOfDay - target;
    const sentWird =
      record.last_sent && record.last_sent.dateKey === local.dateKey ? record.last_sent.wird : null;
    if (delta >= 0 && delta < GRACE_MINUTES && !sentWird) {
      try {
        const status = await sendPush(
          vapid,
          { endpoint: record.endpoint, keys: record.keys },
          wirdNotification(env, { language: record.language }),
        );
        if (status === 404 || status === 410) {
          await deleteSub(env, id);
          return { removed: true, wird: true };
        }
        sentWirdAt = toHM(target);
        changed = true;
        newlySent.push("wird");
      } catch (err) {
        console.error("[cron] wird push failed:", String(err?.message || err).slice(0, 200));
      }
    }
  }

  if (changed) {
    await writeSub(env, id, {
      ...record,
      last_sent: { dateKey: local.dateKey, prayers: sent, wird: sentWirdAt ?? (record.last_sent?.dateKey === local.dateKey ? record.last_sent.wird : null) },
      last_checkin: {
        dateKey: local.dateKey,
        prayers: checkinSent,
      },
      updated_at: new Date().toISOString(),
    });
  }
  return { sent: newlySent };
}

/** Cron entry point: fires every minute. */
export async function runCron(env, scheduledTime) {
  const now = new Date(Number(scheduledTime) || Date.now());
  const vapid = await getVapid(env);
  const subs = await listSubs(env);
  if (subs.length === 0) return { subs: 0 };

  let delivered = 0;
  let removed = 0;

  for (const { id, record } of subs) {
    try {
      const result = await processSub(env, vapid, id, record, now);
      if (result?.removed) removed += 1;
      else if (result?.sent?.length) delivered += 1;
    } catch (err) {
      console.error("[cron] sub failed:", String(err?.message || err).slice(0, 200));
    }
  }

  return { subs: subs.length, delivered, removed };
}
