/* Smart Hijri calendar (pure, unit-tested).
 * Central place for: Hijri date formatting, local ±day adjustment,
 * Ramadan forcing (demo/test mode) and special-day detection.
 * UI code must import from here — never duplicate this logic. */

export interface HijriInfo {
  isRamadan: boolean;
  day: number;
  month: number;
  year: number;
  monthAr: string;
  monthEn: string;
  weekdayAr: string;
  weekdayEn: string;
}

export const HIJRI_MONTHS: { ar: string; en: string }[] = [
  { ar: "محرم", en: "Muharram" },
  { ar: "صفر", en: "Safar" },
  { ar: "ربيع الأول", en: "Rabi' al-Awwal" },
  { ar: "ربيع الآخر", en: "Rabi' al-Thani" },
  { ar: "جمادى الأولى", en: "Jumada al-Ula" },
  { ar: "جمادى الآخرة", en: "Jumada al-Akhirah" },
  { ar: "رجب", en: "Rajab" },
  { ar: "شعبان", en: "Sha'ban" },
  { ar: "رمضان", en: "Ramadan" },
  { ar: "شوال", en: "Shawwal" },
  { ar: "ذو القعدة", en: "Dhul-Qi'dah" },
  { ar: "ذو الحجة", en: "Dhul-Hijjah" },
];

const WEEKDAYS_AR = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const WEEKDAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const ADJ_KEY = "salah:hijri-adj:v1";

/** Local visibility adjustment in days (−2..+2), matching the local mosque/authority announcement. */
export function getHijriAdjustment(): number {
  try {
    const n = Number(localStorage.getItem(ADJ_KEY) || "0");
    return Number.isFinite(n) ? Math.max(-2, Math.min(2, n)) : 0;
  } catch {
    return 0;
  }
}

export function setHijriAdjustment(days: number): void {
  const clamped = Math.max(-2, Math.min(2, Math.round(days)));
  try {
    localStorage.setItem(ADJ_KEY, String(clamped));
  } catch {}
}

function umalquraParts(date: Date): { day: number; month: number; year: number } {
  const fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
    day: "numeric", month: "numeric", year: "numeric",
  });
  const parts = fmt.formatToParts(date);
  return {
    day: Number(parts.find((p) => p.type === "day")?.value || 0),
    month: Number(parts.find((p) => p.type === "month")?.value || 0),
    year: Number(parts.find((p) => p.type === "year")?.value || 0),
  };
}

function buildInfo(p: { day: number; month: number; year: number }, date: Date): HijriInfo {
  const m = HIJRI_MONTHS[p.month - 1] || { ar: "", en: "" };
  return {
    isRamadan: p.month === 9,
    day: p.day,
    month: p.month,
    year: p.year,
    monthAr: m.ar,
    monthEn: m.en,
    weekdayAr: WEEKDAYS_AR[date.getDay()],
    weekdayEn: WEEKDAYS_EN[date.getDay()],
  };
}

/** Hijri info for a date, honoring the local ±day adjustment and the Ramadan force override. */
export function hijriInfo(date = new Date()): HijriInfo {
  try {
    if (typeof localStorage !== "undefined" && localStorage.getItem("salah:ramadan-force") === "1") {
      const raw = Number(localStorage.getItem("salah:ramadan-force-day") || "1");
      const day = Number.isFinite(raw) ? Math.max(1, Math.min(30, Math.round(raw))) : 1;
      const forced = buildInfo({ day, month: 9, year: umalquraParts(date).year }, date);
      return forced;
    }
  } catch {}

  const adj = getHijriAdjustment();
  let d = date;
  if (adj !== 0) {
    d = new Date(date);
    d.setDate(d.getDate() + adj);
  }
  try {
    return buildInfo(umalquraParts(d), date);
  } catch {
    return {
      isRamadan: false, day: 0, month: 0, year: 0,
      monthAr: "", monthEn: "",
      weekdayAr: WEEKDAYS_AR[date.getDay()], weekdayEn: WEEKDAYS_EN[date.getDay()],
    };
  }
}

const SPECIAL_DAYS: Record<string, { ar: string; en: string }> = {
  "1-1": { ar: "رأس السنة الهجرية", en: "Hijri New Year" },
  "1-10": { ar: "يوم عاشوراء", en: "Day of Ashura" },
  "3-12": { ar: "المولد النبوي", en: "Mawlid an-Nabawi" },
  "7-27": { ar: "ليلة الإسراء والمعراج", en: "Night of Isra & Miraj" },
  "8-15": { ar: "ليلة النصف من شعبان", en: "Mid-Sha'ban" },
  "10-1": { ar: "عيد الفطر", en: "Eid al-Fitr" },
  "12-9": { ar: "يوم عرفة", en: "Day of Arafah" },
  "12-10": { ar: "عيد الأضحى", en: "Eid al-Adha" },
};

/** Special Islamic day (Eids, Ashura, Laylat al-Qadr candidates…) for the given Hijri info. */
export function specialDay(info: HijriInfo): { ar: string; en: string } | null {
  if (!info.day || !info.month) return null;
  const named = SPECIAL_DAYS[`${info.month}-${info.day}`];
  if (named) return named;
  // Odd nights of the last ten nights of Ramadan — likeliest Laylat al-Qadr nights.
  if (info.isRamadan && info.day >= 21 && info.day % 2 === 1)
    return { ar: "ليلة من ليالي القدر المرجّحة", en: "Likely Laylat al-Qadr" };
  return null;
}
