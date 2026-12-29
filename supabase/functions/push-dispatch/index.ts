// مُرسل إشعارات الصلاة — Supabase Edge Function
// بينادي عليه pg_cron كل ٥ دقايق، وبيبعت Web Push للمشتركين اللي حان وقت صلاتهم.
// المفاتيح السرية بتجيله من Supabase Secrets، مش من التطبيق.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
type Prayer = (typeof PRAYERS)[number];

const LABELS: Record<string, { ar: string; en: string }> = {
  Fajr: { ar: "الفجر", en: "Fajr" },
  Dhuhr: { ar: "الظهر", en: "Dhuhr" },
  Asr: { ar: "العصر", en: "Asr" },
  Maghrib: { ar: "المغرب", en: "Maghrib" },
  Isha: { ar: "العشاء", en: "Isha" },
};

/** الدقيقة الحالية ورقم اليوم في توقيت المستخدم. */
function localClock(tz: string) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: tz || "Africa/Cairo",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  });
  const parts = fmt.formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  const hour = Number(get("hour") === "24" ? "00" : get("hour"));
  const minute = Number(get("minute"));
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: hour * 60 + minute,
    hour,
  };
}

function hmToMinutes(hm: string) {
  const [h, m] = String(hm || "00:00").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

const timesCache = new Map<string, Record<Prayer, string>>();

async function prayerTimes(lat: number, lon: number, method: number, date: string) {
  const key = `${lat},${lon},${method},${date}`;
  const hit = timesCache.get(key);
  if (hit) return hit;
  const [y, m, d] = date.split("-");
  const url = `https://api.aladhan.com/v1/timings/${d}-${m}-${y}?latitude=${lat}&longitude=${lon}&method=${method}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    const t = json?.data?.timings || {};
    const out = {} as Record<Prayer, string>;
    for (const p of PRAYERS) out[p] = String(t[p] || "").slice(0, 5);
    timesCache.set(key, out);
    return out;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  // الأمان: الطلب لازم يجي بالمفتاح السري (اللي بيتخزن في Vault).
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const provided = req.headers.get("apikey") || req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  if (!secret || provided !== secret) {
    return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 });
  }

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, secret);
  const publicKey = Deno.env.get("VAPID_PUBLIC_KEY");
  const privateKey = Deno.env.get("VAPID_PRIVATE_KEY");
  if (!publicKey || !privateKey) {
    return new Response(JSON.stringify({ error: "VAPID keys missing" }), { status: 500 });
  }
  webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT") ?? "mailto:noreply@salati.app", publicKey, privateKey);

  const { data: subs, error } = await supabase.from("push_subscriptions").select("*");
  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  let sent = 0;
  let pruned = 0;
  const results: any[] = [];

  const alreadySent = async (id: string, kind: string, key: string, date: string) => {
    const { error: insErr } = await supabase
      .from("push_sends")
      .insert({ subscription_id: id, kind, ref: key, sent_date: date });
    // لو الصف موجود (unique) يبقى اتبعت قبل كده
    return !!insErr;
  };

  for (const sub of subs ?? []) {
    const clock = localClock(sub.timezone);
    const times = sub.latitude != null && sub.longitude != null
      ? await prayerTimes(sub.latitude, sub.longitude, sub.calc_method ?? 5, clock.date)
      : null;
    if (!times) continue;

    const lang = sub.language === "en" ? "en" : "ar";
    const payloadBase = {
      icon: "icon-192.png",
      badge: "badge-96.png",
      url: "./",
    };

    // 1) الأذان في وقته (نافذة ٥ دقايق = عمر التشغيل)
    for (const p of PRAYERS) {
      const at = hmToMinutes(times[p]);
      const diff = clock.minutes - at;
      if (diff < 0 || diff > 4) continue;
      if (await alreadySent(sub.id, "athan", p, clock.date)) continue;
      const title = LABELS[p][lang];
      const body = lang === "ar" ? "حان الآن وقت الصلاة" : "It's time to pray";
      const ok = await push(supabase, sub, {
        title, body, tag: `salati-athan-${p}-${clock.date}`, playAthan: !!sub.athan_enabled, ...payloadBase,
      });
      if (ok === "gone") { pruned++; break; }
      if (ok === "sent") sent++;
    }

    // 2) تنبيه السلسلة: سلسلته شغالة، مصلّاش النهاردة، والليل دخل
    if (clock.hour >= 20 && clock.hour <= 23) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("id, streak_days, last_prayer_date")
        .eq("id", sub.user_id)
        .maybeSingle();
      const streak = Number(profile?.streak_days ?? 0);
      const prayedToday = profile?.last_prayer_date === clock.date;
      if (streak > 0 && !prayedToday) {
        if (!(await alreadySent(sub.id, "streak", "streak", clock.date))) {
          const title = lang === "ar" ? "سلسلتك على وشك تكسر" : "Your streak is about to break";
          const body = lang === "ar"
            ? `${streak} يوم مواظبة — لسه فاضل صلاة النهاردة.`
            : `${streak} days strong — today's prayer is still open.`;
          const ok = await push(supabase, sub, { title, body, tag: `salati-streak-${clock.date}`, ...payloadBase });
          if (ok === "gone") pruned++;
          else if (ok === "sent") sent++;
        }
      }
    }

    results.push({ id: sub.id, tz: sub.timezone, local: clock.minutes });
  }

  // تنضيف قديم
  await supabase.from("push_sends").delete().lt("sent_date", new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10));

  return new Response(JSON.stringify({ ok: true, checked: subs?.length ?? 0, sent, pruned }), {
    headers: { "Content-Type": "application/json" },
  });
});

/** بيبعت إشعار واحد. بيرجّع sent / gone (الاشتراك ميت) / failed. */
async function push(supabase: any, sub: any, payload: Record<string, unknown>): Promise<"sent" | "gone" | "failed"> {
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(payload),
    );
    return "sent";
  } catch (err: any) {
    const code = Number(err?.statusCode ?? 0);
    if (code === 404 || code === 410) {
      await supabase.from("push_subscriptions").delete().eq("id", sub.id);
      return "gone";
    }
    return "failed";
  }
}
