// أرقام المجتمع الحقيقية: تُحسب من سجلّ الصلوات والذكر على الجهاز،
// وتُرفع لحساب المستخدم بعد أي تغيير. مفيش أرقام مُختلقة.
import { supabase } from "@/integrations/supabase/client";
import { getLog, streak, type PrayerLog } from "./storage";
import { getDhikrTotal } from "./companion";
import { lastPrayerDate, prayersToday, pushWeeklyScore } from "./community";
import { PRAYER_NAMES, todayKey } from "./prayer";

/** صلوات آخر ٧ أيام، بما فيها اليوم. */
export function weeklyPrayers(log: PrayerLog, now = new Date()): number {
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = todayKey(d);
    for (const p of PRAYER_NAMES) if (log[key]?.[p]) n++;
  }
  return n;
}

/** الشارات اللي الأرقام بتستحقها دلوقتي — مفيش منح يدوي. */
export function earnedBadges(log: PrayerLog = getLog(), now = new Date()): string[] {
  const out: string[] = [];
  if (streak(log) >= 7) out.push("consistent");

  let fajrDays = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    if (log[todayKey(d)]?.Fajr) fajrDays++;
  }
  if (fajrDays >= 6) out.push("fajr");

  if (getDhikrTotal() >= 1000) out.push("dhikr");
  return out;
}

export interface MyStats {
  streak_days: number;
  weekly_prayers: number;
  azkar_count: number;
}

export function myStats(log: PrayerLog = getLog(), now = new Date()): MyStats {
  return {
    streak_days: streak(log),
    weekly_prayers: weeklyPrayers(log, now),
    azkar_count: getDhikrTotal(),
  };
}

export async function pushMyStats(): Promise<boolean> {
  try {
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) return false;
    const log = getLog();
    const s = myStats(log);
    const badge_id = earnedBadges(log).join(",") || null;
    // الرقمين دول بيخلّوا الأصحاب يعرفوا مين سلسلته على وشك تكسر.
    const dayState = { prayers_today: prayersToday(log), last_prayer_date: lastPrayerDate(log) };
    const { error } = await (supabase as any).from("profiles").update({ ...s, ...dayState, badge_id }).eq("id", uid);
    if (!error) void pushWeeklyScore();
    return !error;
  } catch {
    return false;
  }
}

let timer: ReturnType<typeof setTimeout> | undefined;

/** بعد كل صلاة أو ذكر: رفع مؤجّل، مش طلب لكل ضغطة. */
export function scheduleStatsPush(delay = 2500) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { void pushMyStats(); }, delay);
}
