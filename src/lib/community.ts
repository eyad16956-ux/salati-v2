// منطق المجتمع الخاص: دورة الأسبوع (بتبدأ السبت)، الأرقام الأسبوعية،
// وتحديد الصاحب اللي سلسلته على وشك تكسر. كل حاجة بتتحسب من سجلّ الجهاز.
import { supabase } from "@/integrations/supabase/client";
import { getLog, streak, type PrayerLog } from "./storage";
import { getDhikrTotal } from "./companion";
import { PRAYER_NAMES, todayKey } from "./prayer";

/** بداية الأسبوع: السبت ٠٠:٠٠ بالتوقيت المحلي. */
export function weekStartKey(now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const back = (d.getDay() + 1) % 7; // السبت = ٦ → ٠، الأحد = ٠ → ١ … الجمعة = ٥ → ٦
  d.setDate(d.getDate() - back);
  return todayKey(d);
}

/** أول يوم في الأسبوع (السبت) — فيه بنعرض فايز الأسبوع اللي فات. */
export function isFirstDayOfWeek(now = new Date()): boolean {
  return weekStartKey(now) === todayKey(now);
}

export function previousWeekStartKey(now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() - 7);
  return weekStartKey(d);
}

/** صلوات من بداية الأسبوع لحد دلوقتي. */
export function prayersThisWeek(log: PrayerLog = getLog(), now = new Date()): number {
  const start = weekStartKey(now);
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    d.setDate(d.getDate() - i);
    const key = todayKey(d);
    if (key < start) break;
    for (const p of PRAYER_NAMES) if (log[key]?.[p]) n++;
  }
  return n;
}

/** آخر يوم فيه أي صلاة مسجّلة، أو null لو السجل فاضي. */
export function lastPrayerDate(log: PrayerLog = getLog()): string | null {
  let last: string | null = null;
  for (const [date, day] of Object.entries(log || {})) {
    if (!day) continue;
    if (!PRAYER_NAMES.some((p) => day[p])) continue;
    if (!last || date > last) last = date;
  }
  return last;
}

export function prayersToday(log: PrayerLog = getLog(), now = new Date()): number {
  const day = log[todayKey(now)];
  if (!day) return 0;
  return PRAYER_NAMES.filter((p) => day[p]).length;
}

/** الساعة اللي بعدها اليوم «قرب يخلص» — من ٨ بالليل. */
export const AT_RISK_HOUR = 20;

export interface AtRiskPerson {
  streak_days?: number | null;
  last_prayer_date?: string | null;
  prayers_today?: number | null;
}

/**
 * سلسلته شغّالة، ومصلّاش النهاردة، واليوم قرب يخلص.
 * ملاحظة: الرقم بييجي من آخر مزامنة للصاحب، فممكن يتأخر شوية.
 */
export function isAtRiskToday(p: AtRiskPerson, now = new Date()): boolean {
  if (!p) return false;
  if ((p.streak_days ?? 0) <= 0) return false;
  if (now.getHours() < AT_RISK_HOUR) return false;
  if ((p.prayers_today ?? 0) > 0) return false;
  const today = todayKey(now);
  return (p.last_prayer_date ?? "") !== today;
}

/** يرفع رقم الأسبوع الحالي لجدول weekly_scores. */
export async function pushWeeklyScore(now = new Date()): Promise<boolean> {
  try {
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) return false;
    const log = getLog();
    const row = {
      user_id: uid,
      week_start: weekStartKey(now),
      prayers: prayersThisWeek(log, now),
      azkar: getDhikrTotal(),
      streak_best: streak(log),
      updated_at: new Date().toISOString(),
    };
    const { error } = await (supabase as any)
      .from("weekly_scores")
      .upsert(row, { onConflict: "user_id,week_start" });
    return !error;
  } catch {
    return false;
  }
}

export type WeeklyRow = {
  user_id: string;
  week_start: string;
  prayers: number;
  azkar: number;
  points: number;
  streak_best: number;
};

/** أرقام أسبوع معيّن لناس محددة. */
export async function fetchWeekly(weekStart: string, userIds: string[]): Promise<WeeklyRow[]> {
  if (!userIds.length) return [];
  const { data } = await (supabase as any)
    .from("weekly_scores")
    .select("user_id, week_start, prayers, azkar, points, streak_best")
    .eq("week_start", weekStart)
    .in("user_id", userIds);
  return ((data as any[]) || []) as WeeklyRow[];
}
