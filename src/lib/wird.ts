/**
 * «وردي» — ورد القرآن اليومي.
 *
 * كل الحالة محلية في localStorage (salah:wird:v1) عشان تشتغل أوفلاين ومن غير حساب،
 * زي باقي بيانات التطبيق. الورد بيمشي بالصفحة: بيبدأ من الصفحة اللي واقف عندها
 * وبيتحسب كل ما يقلّب صفحة لقدّام، ولما يوصل عدد صفحات ورده بيتعلّم اليوم خلص
 * وبيدخل في السلسلة.
 */
import { PRAYER_NAMES, todayKey } from "./prayer";

export const WIRD_KEY = "salah:wird:v1";
export const TOTAL_PAGES = 604;

export interface WirdState {
  /** كام صفحة في اليوم — 0 يعني لسه ما حددش ورد */
  perDay: number;
  /** أول صفحة في ورد النهاردة */
  start: number;
  /** صفحات اتقروا النهاردة */
  pages: number;
  /** إجمالي الصفحات المقروءة في الختمة (0..604) */
  read: number;
  /** آخر صفحة واقف عندها */
  lastPage: number;
  /** يوم الورد الحالي (YYYY-MM-DD) */
  day: string;
  /** الأيام اللي خلّص فيها ورده */
  done: string[];
  /** وقت التنبيه "HH:MM" */
  remindAt: string | null;
  remindOn: boolean;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function blank(): WirdState {
  return {
    perDay: 0,
    start: 1,
    pages: 0,
    read: 0,
    lastPage: 1,
    day: todayKey(),
    done: [],
    remindAt: null,
    remindOn: false,
  };
}

/** بيقرأ الحالة، وبيبدأ ورد يوم جديد لو اليوم اتغير. */
export function getWird(): WirdState {
  let s: WirdState;
  try {
    const raw = localStorage.getItem(WIRD_KEY);
    s = raw ? { ...blank(), ...(JSON.parse(raw) as Partial<WirdState>) } : blank();
  } catch {
    s = blank();
  }
  if (!Array.isArray(s.done)) s.done = [];
  s.perDay = clamp(Math.round(Number(s.perDay) || 0), 0, TOTAL_PAGES);
  s.lastPage = clamp(Math.round(Number(s.lastPage) || 1), 1, TOTAL_PAGES);
  s.read = clamp(Math.round(Number(s.read) || 0), 0, TOTAL_PAGES);
  s.pages = clamp(Math.round(Number(s.pages) || 0), 0, TOTAL_PAGES);
  s.start = clamp(Math.round(Number(s.start) || s.lastPage || 1), 1, TOTAL_PAGES);
  s.remindOn = !!s.remindOn;
  s.remindAt = typeof s.remindAt === "string" && /^\d{2}:\d{2}$/.test(s.remindAt) ? s.remindAt : null;
  if (s.remindAt === null) s.remindOn = false;

  const today = todayKey();
  if (s.day !== today) {
    s.day = today;
    s.pages = 0;
    s.start = s.lastPage;
  }
  return s;
}

export function setWird(s: WirdState): WirdState {
  try {
    localStorage.setItem(WIRD_KEY, JSON.stringify(s));
  } catch {
    /* التخزين مقفول — بنكمل في الذاكرة */
  }
  return s;
}

/**
 * بيحدد الورد: عدد الصفحات، والبداية من الصفحة اللي واقف عندها.
 * fromPage: الصفحة اللي على الشاشة دلوقتي — بتتغلب على lastPage عشان لو الصفحة
 * جت من ?page= أو من الراوت قبل أي تقليب، الورد ما يبدأش من صفحة ١.
 */
export function setWirdPerDay(perDay: number, fromPage?: number): WirdState {
  const s = getWird();
  const n = clamp(Math.round(Number(perDay) || 0), 0, TOTAL_PAGES);
  s.perDay = n;
  if (n > 0) {
    const here = clamp(Math.round(Number(fromPage) || 0), 0, TOTAL_PAGES);
    if (here > 0) s.lastPage = here;
    s.start = s.lastPage;
    s.pages = Math.min(s.pages, n);
  }
  return setWird(s);
}

/** بيوقف الورد من غير ما يمسح الختمة أو الأيام اللي خلصت. */
export function stopWird(): WirdState {
  const s = getWird();
  s.perDay = 0;
  s.pages = 0;
  return setWird(s);
}

/** بيسجّل صفحة التقليب: بيتنادى بس مع التقليب لقدّام. */
export function noteTurn(step = 1): WirdState {
  const s = getWird();
  if (!s.perDay) return s;
  const add = clamp(Math.round(step), 1, 2);
  s.pages = Math.min(TOTAL_PAGES, s.pages + add);
  s.read = Math.min(TOTAL_PAGES, s.read + add);
  if (s.pages >= s.perDay) markDay(s);
  return setWird(s);
}

/** بيسجّل آخر صفحة واقف عندها (من غير ما يزوّد عدّاد الورد). */
export function notePage(page: number): WirdState {
  const s = getWird();
  s.lastPage = clamp(Math.round(Number(page) || 1), 1, TOTAL_PAGES);
  return setWird(s);
}

function markDay(s: WirdState) {
  const today = todayKey();
  if (!s.done.includes(today)) s.done = [...s.done, today].slice(-400);
}

/** «خلصت ورد النهاردة» بإيده — لو قرا ورق أو بره التطبيق. */
export function markWirdDone(): WirdState {
  const s = getWird();
  if (!s.perDay) return s;
  const add = Math.max(0, s.perDay - s.pages);
  s.pages = s.perDay;
  s.read = Math.min(TOTAL_PAGES, s.read + add);
  markDay(s);
  return setWird(s);
}

/** ختمة جديدة من الأول. */
export function restartKhatma(): WirdState {
  const s = getWird();
  s.read = 0;
  s.pages = 0;
  s.lastPage = 1;
  s.start = 1;
  return setWird(s);
}

export function setWirdReminder(on: boolean, at: string | null): WirdState {
  const s = getWird();
  const ok = typeof at === "string" && /^\d{2}:\d{2}$/.test(at);
  s.remindAt = ok ? at : s.remindAt;
  s.remindOn = !!on && !!s.remindAt;
  return setWird(s);
}

/* ------------------------------ حسابات ------------------------------ */

export const wirdDoneToday = (w: WirdState) => w.perDay > 0 && w.pages >= w.perDay;

export const todayPct = (w: WirdState) =>
  w.perDay > 0 ? Math.min(100, Math.round((w.pages / w.perDay) * 100)) : 0;

export const khatmaPct = (w: WirdState) => Math.min(100, Math.round((w.read / TOTAL_PAGES) * 100));

/** فاضل كام يوم على الختمة حسب ورده الحالي. */
export const daysToKhatma = (w: WirdState) =>
  w.perDay > 0 ? Math.max(0, Math.ceil((TOTAL_PAGES - w.read) / w.perDay)) : 0;

/** باقي كام صفحة النهاردة. */
export const pagesLeftToday = (w: WirdState) => Math.max(0, w.perDay - w.pages);

export const wirdDoneOn = (dateKey: string) => getWird().done.includes(dateKey);

/**
 * السلسلة اللي في الرئيسية: اليوم بيتحسب لو صلواته الخمس كاملة أو خلّص ورده.
 * (سلسلة الحديقة والمجتمع فضلت على الصلوات لوحدها.)
 */
export function worshipStreak(log: Record<string, Partial<Record<string, boolean>>>, now = new Date()): number {
  const done = new Set(getWird().done);
  let s = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const k = todayKey(d);
    const five = PRAYER_NAMES.filter((p) => log[k]?.[p]).length === 5;
    if (five || done.has(k)) s++;
    else if (i === 0) continue; // النهاردة لسه مخلصش — مش بيكسر السلسلة
    else break;
  }
  return s;
}
