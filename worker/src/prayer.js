export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

export const LABELS = {
  ar: { Fajr: "الفجر", Dhuhr: "الظهر", Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء" },
  en: { Fajr: "Fajr", Dhuhr: "Dhuhr", Asr: "Asr", Maghrib: "Maghrib", Isha: "Isha" },
};

const pad = (n) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" and the wall-clock parts, in an IANA timezone. */
export function localParts(date, timeZone) {
  let fmt;
  try {
    fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  } catch {
    fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  }
  const parts = fmt.formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t)?.value || "00";
  const hour = get("hour") === "24" ? "00" : get("hour");
  const year = Number(get("year"));
  const month = Number(get("month"));
  const day = Number(get("day"));
  return {
    year,
    month,
    day,
    hour: Number(hour),
    minute: Number(get("minute")),
    dateKey: `${year}-${pad(month)}-${pad(day)}`,
    minutesOfDay: Number(hour) * 60 + Number(get("minute")),
  };
}

/** "HH:mm" -> minutes since midnight, or null. */
export function toMinutes(hm) {
  if (typeof hm !== "string" || !hm.includes(":")) return null;
  const [h, m] = hm.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

export function toHM(minutes) {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

function timesKey(lat, lon, method, year, month) {
  return `t:${Number(lat).toFixed(2)},${Number(lon).toFixed(2)},${method}:${year}-${pad(month)}`;
}

/**
 * Whole-month timings for one location + method, cached in KV so the
 * every-minute cron does not call aladhan.com 1440 times a day.
 * The app itself reads the same aladhan API, so the numbers match what the
 * user sees on screen.
 */
export async function getMonthTimings(env, { lat, lon, method, year, month }) {
  const key = timesKey(lat, lon, method, year, month);
  const hit = await env.SALATI_KV.get(key, "json");
  if (hit && typeof hit === "object") return hit;

  const url =
    `https://api.aladhan.com/v1/calendar/${year}/${month}` +
    `?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&method=${encodeURIComponent(method)}`;

  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) {
    console.error("aladhan calendar failed", res.status);
    return null;
  }

  const body = await res.json();
  const days = Array.isArray(body?.data) ? body.data : [];
  const map = {};
  for (const entry of days) {
    const greg = entry?.date?.gregorian?.date; // "DD-MM-YYYY"
    if (!greg) continue;
    const [d, m, y] = greg.split("-");
    const out = {};
    for (const p of PRAYERS) {
      const raw = entry?.timings?.[p];
      if (typeof raw === "string" && raw.includes(":")) out[p] = raw.slice(0, 5);
    }
    map[`${y}-${m}-${d}`] = out;
  }

  if (Object.keys(map).length === 0) return null;

  // Keep it a bit past the month so a late cron still finds it.
  await env.SALATI_KV.put(key, JSON.stringify(map), { expirationTtl: 60 * 60 * 24 * 40 });
  return map;
}
