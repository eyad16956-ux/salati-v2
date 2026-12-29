/* منطق الوضع الرمضاني: بداية رمضان، عدّ الأيام، الإمساكية من مواقيت حقيقية،
 * أجزاء الختمة، وتحديات اليوم. كل حاجة محسوبة أو مسحوبة من مصدر حقيقي —
 * مفيش وقت أو تاريخ مكتوب بالإيد.
 */
import { hijriInfo } from "./hijri";
import { todayKey, type CalcMethodId } from "./prayer";
import { RAMADAN_VERSES, RAMADAN_DUAS, type RamadanText } from "./ramadan-content";
import type { RamadanDay } from "./companion";

/* ---------------- موسم رمضان ---------------- */

export interface RamadanSeason {
  /** السنة الهجرية لرمضان الجاي أو الحالي */
  year: number;
  /** أول يوم رمضان (مفتاح التاريخ المحلي) */
  startKey: string;
  /** آخر يوم رمضان */
  endKey: string;
  /** عدد أيام رمضان حسب تقويم أم القرى */
  days: number;
  /** إحنا جوه رمضان؟ */
  isNow: boolean;
  /** رقم اليوم في رمضان (١..٣٠) — null لو لسه مجاش */
  dayNumber: number | null;
  /** كام يوم باقي على رمضان (٠ لو إحنا فيه) */
  daysUntil: number;
}

function midnight(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
function keyOf(d: Date): string {
  return todayKey(d);
}

/** أول أيام رمضان الجاي (أو الحالي) + طوله، من نفس التقويم اللي التطبيق بيستخدمه. */
export function ramadanSeason(now = new Date()): RamadanSeason {
  const today = midnight(now);
  const info = hijriInfo(now);

  let start: Date;
  if (info.isRamadan && info.day > 0) {
    start = addDays(today, -(info.day - 1));
  } else {
    start = today;
    for (let i = 0; i < 400; i++) {
      const d = addDays(today, i);
      const h = hijriInfo(d);
      if (h.isRamadan && h.day === 1) { start = d; break; }
      if (i === 399) start = d;
    }
  }

  let end = start;
  let days = 0;
  for (let i = 0; i < 31; i++) {
    const d = addDays(start, i);
    if (!hijriInfo(d).isRamadan) break;
    end = d;
    days = i + 1;
  }
  if (!days) days = 30;

  const isNow = hijriInfo(now).isRamadan;
  const dayNumber = isNow ? Math.min(days, Math.max(1, hijriInfo(now).day)) : null;
  const daysUntil = isNow ? 0 : Math.max(0, Math.round((start.getTime() - today.getTime()) / 86400000));

  return {
    year: hijriInfo(start).year,
    startKey: keyOf(start),
    endKey: keyOf(end),
    days,
    isNow,
    dayNumber,
    daysUntil,
  };
}

/* ---------------- الإمساكية: مواقيت حقيقية من الأذان ---------------- */

export interface ImsakiyaDay {
  /** يوم رمضان ١..٣٠ */
  day: number;
  /** التاريخ الميلادي DD/MM */
  date: string;
  /** مفتاح التاريخ المحلي yyyy-mm-dd */
  key: string;
  imsak: string;
  fajr: string;
  maghrib: string;
  isha: string;
}

interface AladhanDay {
  timings: Record<string, string>;
  date: { gregorian: { date: string }; hijri: { day: string; month: { number: number }; year: string } };
}

const CAL_KEY = "salah:ramadan-cal:v1";
const hhmm = (v: string | undefined) => (v || "").slice(0, 5);

function localKeyFromDdMmYyyy(ddmmyyyy: string): string {
  const [dd, mm, yyyy] = ddmmyyyy.split("-");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * كل أيام رمضان بمواقيت حقيقية من aladhan — نفس المصدر ونفس طريقة الحساب
 * اللي التطبيق بيستخدمها في مواقيت الصلاة (مكانه المحفوظ + طريقته).
 */
export async function fetchImsakiya(
  lat: number,
  lon: number,
  method: CalcMethodId,
  hijriYear: number
): Promise<ImsakiyaDay[]> {
  const cacheKey = `${lat.toFixed(3)},${lon.toFixed(3)}:${method}:${hijriYear}`;
  try {
    const raw = localStorage.getItem(CAL_KEY);
    if (raw) {
      const c = JSON.parse(raw);
      if (c?.key === cacheKey && Array.isArray(c.days) && c.days.length) return c.days as ImsakiyaDay[];
    }
  } catch {}

  const url = `https://api.aladhan.com/v1/hijriCalendar/${hijriYear}/9?latitude=${lat}&longitude=${lon}&method=${method}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("تعذّر تحميل الإمساكية");
  const json = (await res.json()) as { data: AladhanDay[] };
  const days: ImsakiyaDay[] = (json.data || [])
    .filter((d) => d?.date?.hijri?.month?.number === 9 && d?.date?.hijri?.year === String(hijriYear))
    .map((d) => ({
      day: Number(d.date.hijri.day),
      date: (() => {
        const [dd, mm] = d.date.gregorian.date.split("-");
        return `${dd}/${mm}`;
      })(),
      key: localKeyFromDdMmYyyy(d.date.gregorian.date),
      imsak: hhmm(d.timings.Imsak),
      fajr: hhmm(d.timings.Fajr),
      maghrib: hhmm(d.timings.Maghrib),
      isha: hhmm(d.timings.Isha),
    }));

  if (!days.length) throw new Error("مفيش بيانات إمساكية");
  try { localStorage.setItem(CAL_KEY, JSON.stringify({ key: cacheKey, days, at: Date.now() })); } catch {}
  return days;
}

export function imsakiyaFor(days: ImsakiyaDay[], key: string): ImsakiyaDay | null {
  return days.find((d) => d.key === key) || null;
}

/* ---------------- الختمة: أجزاء القرآن ---------------- */

export const JUZ_COUNT = 30;
const TOTAL_QURAN_PAGES = 604;

/** عدد صفحات الجزء في مصحف المدينة (٦٠٤ صفحة). */
export function juzPageCount(juz: number): number {
  if (juz === 1) return 21;
  if (juz === 30) return 23;
  if (juz >= 2 && juz <= 29) return 20;
  return 0;
}

export function juzPageRange(juz: number): { from: number; to: number } {
  if (juz <= 1) return { from: 1, to: 21 };
  if (juz >= 30) return { from: 582, to: TOTAL_QURAN_PAGES };
  const from = 22 + (juz - 2) * 20;
  return { from, to: from + 19 };
}

/** صفحة اليوم المطلوبة عشان يخلص الختمة قبل آخر رمضان. */
export function dailyPlan(remainingJuz: number, daysLeft: number): { pagesPerDay: number; juzPerDay: string } {
  const pages = remainingJuz * 20.13;
  const days = Math.max(1, daysLeft);
  const pagesPerDay = Math.max(1, Math.ceil(pages / days));
  const perDay = remainingJuz / days;
  const juzPerDay = perDay >= 1 ? `${Math.ceil(perDay)} جزء` : `${Math.max(1, Math.round(perDay * 20))} صفحة`;
  return { pagesPerDay, juzPerDay };
}

/* ---------------- تحديات اليوم ---------------- */

export type ChallengeId = keyof RamadanDay;

export const RAMADAN_CHALLENGES: { id: ChallengeId; ar: string; en: string; hintAr: string }[] = [
  { id: "quran", ar: "قراءة القرآن", en: "Quran reading", hintAr: "وردك اليوم من القرآن" },
  { id: "morningAdhkar", ar: "أذكار الصباح", en: "Morning adhkar", hintAr: "أذكار الصباح كاملة" },
  { id: "eveningAdhkar", ar: "أذكار المساء", en: "Evening adhkar", hintAr: "أذكار المساء كاملة" },
  { id: "istighfar", ar: "استغفار ١٠٠ مرة", en: "100 istighfar", hintAr: "استغفر الله ١٠٠ مرة" },
  { id: "taraweeh", ar: "التراويح", en: "Taraweeh", hintAr: "صلاة التراويح أو القيام" },
  { id: "charity", ar: "صدقة", en: "Charity", hintAr: "صدقة أو معروف اليوم" },
  { id: "dua", ar: "دعاء", en: "Dua", hintAr: "دعوة صادقة لنفسك ولأهلك" },
];

/** الأهداف القديمة (السحور والإفطار) — فضلت شغالة زي ما هي. */
export const RAMADAN_EXTRAS: { id: ChallengeId; ar: string; en: string }[] = [
  { id: "suhoor", ar: "السحور", en: "Suhoor" },
  { id: "iftar", ar: "الإفطار", en: "Iftar" },
];

export function challengeScore(day: RamadanDay | undefined): number {
  if (!day) return 0;
  return RAMADAN_CHALLENGES.filter((c) => day[c.id]).length;
}

/** عدد الأيام اللي خلّص فيها كل التحديات السبعة. */
export function fullDays(log: Record<string, RamadanDay>): number {
  return Object.values(log).filter((d) => challengeScore(d) === RAMADAN_CHALLENGES.length).length;
}

/** كل التكات اللي اتسجلت في الموسم — «الإنجازات». */
export function totalTicks(log: Record<string, RamadanDay>): number {
  return Object.values(log).reduce((n, d) => n + challengeScore(d), 0);
}

/* ---------------- آية ودعاء اليوم ---------------- */

function dayIndex(now = new Date(), len: number): number {
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = Math.floor((now.getTime() - start.getTime()) / 86400000);
  return ((diff % len) + len) % len;
}

export function dailyVerse(now = new Date()): RamadanText {
  return RAMADAN_VERSES[dayIndex(now, RAMADAN_VERSES.length)];
}
export function dailyDua(now = new Date()): RamadanText {
  return RAMADAN_DUAS[dayIndex(now, RAMADAN_DUAS.length)];
}

export function verseRef(t: RamadanText): string {
  return `سورة ${t.surahName} — الآية ${t.ayah}`;
}
