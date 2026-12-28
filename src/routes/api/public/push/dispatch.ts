import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";

const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
const LABELS_AR: Record<string, string> = {
  Fajr: "الفجر", Dhuhr: "الظهر", Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء",
};
const LABELS_EN: Record<string, string> = {
  Fajr: "Fajr", Dhuhr: "Dhuhr", Asr: "Asr", Maghrib: "Maghrib", Isha: "Isha",
};

function configureVapid() {
  const subject = process.env.VAPID_SUBJECT || "mailto:noreply@example.com";
  const publicKey =
    "BHpLxoSIXtrZD7UiJpFXiZsWOsVz_BraPVcUi8bKA5wGvNouLkLkfWuLo5VogfeSdliW_c49pR3mhd81NbfVrp4";
  const privateKey = process.env.VAPID_PRIVATE_KEY!;
  webpush.setVapidDetails(subject, publicKey, privateKey);
}

async function fetchTimings(lat: number, lon: number, date: Date, method: number) {
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = date.getUTCFullYear();
  const url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${lat}&longitude=${lon}&method=${method}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`aladhan ${res.status}`);
  const json: any = await res.json();
  const t = json?.data?.timings || {};
  const out: Record<string, string> = {};
  for (const p of PRAYERS) out[p] = String(t[p] || "").slice(0, 5);
  return out as Record<(typeof PRAYERS)[number], string>;
}

/** Get the user's local Y-M-D-H-M based on their IANA timezone */
function nowInTz(tz: string) {
  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hour12: false,
    });
    const parts = fmt.formatToParts(new Date());
    const get = (t: string) => parts.find((p) => p.type === t)?.value || "00";
    return {
      y: Number(get("year")),
      mo: Number(get("month")),
      d: Number(get("day")),
      h: Number(get("hour") === "24" ? "00" : get("hour")),
      m: Number(get("minute")),
    };
  } catch {
    const n = new Date();
    return {
      y: n.getUTCFullYear(), mo: n.getUTCMonth() + 1, d: n.getUTCDate(),
      h: n.getUTCHours(), m: n.getUTCMinutes(),
    };
  }
}

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Cron-Secret, apikey",
};

function isAuthorized(request: Request): boolean {
  const secret = process.env.DISPATCH_SECRET;
  if (!secret) return false;
  const header =
    request.headers.get("x-cron-secret") ||
    (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  return header === secret;
}

export const Route = createFileRoute("/api/public/push/dispatch")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: cors }),
      POST: async ({ request }) => {
        if (!isAuthorized(request)) {
          return new Response(JSON.stringify({ error: "unauthorized" }), {
            status: 401, headers: { "Content-Type": "application/json", ...cors },
          });
        }
        try {
          configureVapid();
        } catch (e: any) {
          return new Response(JSON.stringify({ error: "vapid not configured" }), {
            status: 500, headers: { "Content-Type": "application/json", ...cors },
          });
        }

        const supabase = createClient(
          process.env.SUPABASE_URL!,
          process.env.SUPABASE_SERVICE_ROLE_KEY!,
          { auth: { persistSession: false, autoRefreshToken: false } }
        );

        const { data: subs, error } = await supabase
          .from("push_subscriptions")
          .select("*");
        if (error) {
          return new Response(JSON.stringify({ error: error.message }), {
            status: 500, headers: { "Content-Type": "application/json", ...cors },
          });
        }

        // Cache timings per (lat,lon,method,date) to avoid repeated API calls
        const cache = new Map<string, Record<string, string>>();
        let sent = 0;
        let removed = 0;

        for (const sub of subs || []) {
          try {
            const tz = sub.timezone || "UTC";
            const local = nowInTz(tz);
            const dateUtc = new Date(Date.UTC(local.y, local.mo - 1, local.d));
            const cacheKey = `${sub.latitude.toFixed(2)}|${sub.longitude.toFixed(2)}|${sub.calc_method}|${local.y}-${local.mo}-${local.d}`;
            let timings = cache.get(cacheKey);
            if (!timings) {
              timings = await fetchTimings(sub.latitude, sub.longitude, dateUtc, sub.calc_method);
              cache.set(cacheKey, timings);
            }

            const reminderMin = Math.max(0, Number(sub.reminder_minutes) || 0);
            let toSend: { kind: "athan" | "reminder"; prayer: string } | null = null;

            for (const p of PRAYERS) {
              const hm = timings[p];
              if (!hm || !hm.includes(":")) continue;
              const [ph, pm] = hm.split(":").map(Number);
              const prayerMinutes = ph * 60 + pm;
              const nowMinutes = local.h * 60 + local.m;

              if (prayerMinutes === nowMinutes && sub.athan_enabled) {
                toSend = { kind: "athan", prayer: p };
                break;
              }
              if (reminderMin > 0 && prayerMinutes - reminderMin === nowMinutes) {
                toSend = { kind: "reminder", prayer: p };
                break;
              }
            }

            if (!toSend) continue;

            const dateKey = `${local.y}-${String(local.mo).padStart(2,"0")}-${String(local.d).padStart(2,"0")}`;
            const sentKey = `${dateKey}:${toSend.prayer}:${toSend.kind}`;
            if (sub.last_sent_key === sentKey) continue;

            const lang = sub.language === "en" ? "en" : "ar";
            const labels = lang === "ar" ? LABELS_AR : LABELS_EN;
            const prayerLabel = labels[toSend.prayer];
            const payload = toSend.kind === "athan"
              ? {
                  title: lang === "ar" ? `حان وقت ${prayerLabel}` : `Time for ${prayerLabel}`,
                  body: lang === "ar" ? "حيّ على الصلاة" : "Hayya 'ala salah",
                  tag: `salati-${toSend.prayer}`,
                  playAthan: true,
                  requireInteraction: true,
                }
              : {
                  title: lang === "ar"
                    ? `${prayerLabel} بعد ${reminderMin} دقيقة`
                    : `${prayerLabel} in ${reminderMin} min`,
                  body: lang === "ar" ? "استعد للصلاة" : "Get ready",
                  tag: `salati-reminder-${toSend.prayer}`,
                };

            try {
              await webpush.sendNotification(
                {
                  endpoint: sub.endpoint,
                  keys: { p256dh: sub.p256dh, auth: sub.auth },
                },
                JSON.stringify(payload)
              );
              await supabase
                .from("push_subscriptions")
                .update({ last_sent_key: sentKey, updated_at: new Date().toISOString() })
                .eq("endpoint", sub.endpoint);
              sent++;
            } catch (err: any) {
              const status = err?.statusCode;
              if (status === 404 || status === 410) {
                await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
                removed++;
              } else {
                console.error("push send error", status, err?.body);
              }
            }
          } catch (e) {
            console.error("sub processing error", e);
          }
        }

        return new Response(JSON.stringify({ ok: true, sent, removed, total: subs?.length || 0 }), {
          status: 200, headers: { "Content-Type": "application/json", ...cors },
        });
      },
    },
  },
});