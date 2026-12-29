import { todayKey } from "./prayer";
import { juzPageCount } from "./ramadan";

/* ===================== Dhikr ===================== */
export interface DhikrItem { ar: string; en: string; translit?: string; target?: number }

export const DHIKR_MORNING: DhikrItem[] = [
  { ar: "سبحان الله وبحمده", en: "Glory and praise to Allah", target: 100 },
  { ar: "أصبحنا وأصبح الملك لله", en: "We have entered the morning and so has the dominion of Allah", target: 1 },
  { ar: "اللهم بك أصبحنا وبك أمسينا", en: "O Allah, by You we enter the morning and the evening", target: 1 },
];
export const DHIKR_EVENING: DhikrItem[] = [
  { ar: "أمسينا وأمسى الملك لله", en: "We have entered the evening and so has the dominion of Allah", target: 1 },
  { ar: "اللهم ما أمسى بي من نعمة فمنك وحدك", en: "O Allah, whatever blessing I have received this evening is from You alone", target: 1 },
  { ar: "سبحان الله وبحمده", en: "Glory and praise to Allah", target: 100 },
];
export const DHIKR_AFTER_PRAYER: DhikrItem[] = [
  { ar: "أستغفر الله", en: "I seek Allah's forgiveness", target: 3 },
  { ar: "سبحان الله", en: "Glory be to Allah", target: 33 },
  { ar: "الحمد لله", en: "Praise be to Allah", target: 33 },
  { ar: "الله أكبر", en: "Allah is the Greatest", target: 34 },
  { ar: "لا إله إلا الله وحده لا شريك له", en: "There is no god but Allah alone, no partner with Him", target: 1 },
];

export function suggestedDhikr(now = new Date()): { kind: "morning" | "evening" | "after_prayer"; list: DhikrItem[] } {
  const h = now.getHours();
  const custom = getCustomDhikr();
  if (h >= 4 && h < 11) return { kind: "morning", list: [...DHIKR_MORNING, ...custom] };
  if (h >= 16 && h < 21) return { kind: "evening", list: [...DHIKR_EVENING, ...custom] };
  return { kind: "after_prayer", list: [...DHIKR_AFTER_PRAYER, ...custom] };
}

/* ---- Custom dhikr (user-added) ---- */
const CUSTOM_DHIKR_KEY = "salah:dhikr-custom:v1";
export function getCustomDhikr(): DhikrItem[] {
  try { return JSON.parse(localStorage.getItem(CUSTOM_DHIKR_KEY) || "[]"); } catch { return []; }
}
export function addCustomDhikr(item: DhikrItem): DhikrItem[] {
  const list = getCustomDhikr();
  list.push({ ar: item.ar, en: item.en || item.ar, target: item.target || 33 });
  try { localStorage.setItem(CUSTOM_DHIKR_KEY, JSON.stringify(list)); } catch {}
  return list;
}
export function removeCustomDhikr(idx: number): DhikrItem[] {
  const list = getCustomDhikr();
  list.splice(idx, 1);
  try { localStorage.setItem(CUSTOM_DHIKR_KEY, JSON.stringify(list)); } catch {}
  return list;
}

// عدّاد الذكر الكلي — الأساس الحقيقي لرقم «الأذكار» في المجتمع.
const DHIKR_TOTAL_KEY = "salah:dhikr-total:v1";
export function getDhikrTotal(): number {
  try { return Math.max(0, Math.floor(Number(localStorage.getItem(DHIKR_TOTAL_KEY) || 0) || 0)); } catch { return 0; }
}
export function addDhikrTotal(n = 1): number {
  const next = getDhikrTotal() + n;
  try { localStorage.setItem(DHIKR_TOTAL_KEY, String(next)); } catch {}
  return next;
}

const DHIKR_KEY = "salah:dhikr:v1";
interface DhikrState { count: number; date: string; bestStreak: number; lastSavedDate?: string }
const DEFAULT_DHIKR: DhikrState = { count: 0, date: todayKey(), bestStreak: 0 };

export function getDhikr(): DhikrState {
  try {
    const raw = localStorage.getItem(DHIKR_KEY);
    const s: DhikrState = raw ? JSON.parse(raw) : DEFAULT_DHIKR;
    if (s.date !== todayKey()) { s.count = 0; s.date = todayKey(); }
    return s;
  } catch { return { ...DEFAULT_DHIKR }; }
}
export function setDhikr(s: DhikrState) {
  try { localStorage.setItem(DHIKR_KEY, JSON.stringify(s)); } catch {}
}
export function incDhikr(): DhikrState {
  const s = getDhikr();
  s.count += 1;
  setDhikr(s);
  addDhikrTotal(1);
  return s;
}
export function resetDhikr(): DhikrState {
  const s = getDhikr();
  s.count = 0;
  setDhikr(s);
  return s;
}
export function saveDhikrSession(): DhikrState {
  const s = getDhikr();
  // any save with count>0 contributes to consecutive-day "best streak"
  if (s.count > 0) {
    const today = todayKey();
    const yest = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return todayKey(d); })();
    if (s.lastSavedDate === today) {
      // already counted today
    } else if (s.lastSavedDate === yest) {
      s.bestStreak = (s.bestStreak || 0) + 1; // continued
    } else {
      s.bestStreak = Math.max(s.bestStreak || 0, 1);
    }
    s.lastSavedDate = today;
    setDhikr(s);
  }
  return s;
}

/* ===================== Quran ===================== */
export type QuranGoalKind = "page" | "partial" | "khatma";
export interface QuranGoal { kind: QuranGoalKind; pagesPerDay: number }
export interface QuranState {
  goal: QuranGoal;
  pagesRead: number;          // total pages ever read
  todayPages: number;         // pages read today
  date: string;
  juzDone: number[];          // أجزاء اتقرت في الختمة (١..٣٠)
}
const QURAN_KEY = "salah:quran:v1";
const DEFAULT_QURAN: QuranState = { goal: { kind: "page", pagesPerDay: 1 }, pagesRead: 0, todayPages: 0, date: todayKey(), juzDone: [] };
const TOTAL_QURAN_PAGES = 604;

export function getQuran(): QuranState {
  try {
    const raw = localStorage.getItem(QURAN_KEY);
    const s: QuranState = raw ? { ...DEFAULT_QURAN, ...JSON.parse(raw) } : { ...DEFAULT_QURAN };
    if (!Array.isArray(s.juzDone)) s.juzDone = [];
    if (s.date !== todayKey()) { s.todayPages = 0; s.date = todayKey(); }
    return s;
  } catch { return { ...DEFAULT_QURAN }; }
}
export function setQuran(s: QuranState) {
  try { localStorage.setItem(QURAN_KEY, JSON.stringify(s)); } catch {}
}
export function addQuranPages(n: number): QuranState {
  const s = getQuran();
  s.todayPages = Math.max(0, s.todayPages + n);
  s.pagesRead = Math.max(0, s.pagesRead + n);
  setQuran(s);
  return s;
}
export function setQuranGoal(goal: QuranGoal): QuranState {
  const s = getQuran();
  s.goal = goal;
  setQuran(s);
  return s;
}
/** يعلّم جزء في الختمة أو يشيله — وبيحدّث صفحات القرآن عشان الشاشتين يفضلوا متسقين. */
export function toggleJuz(juz: number): QuranState {
  if (juz < 1 || juz > 30) return getQuran();
  const s = getQuran();
  const has = s.juzDone.includes(juz);
  if (has) {
    s.juzDone = s.juzDone.filter((j) => j !== juz);
    s.pagesRead = Math.max(0, s.pagesRead - juzPageCount(juz));
  } else {
    s.juzDone = [...s.juzDone, juz].sort((a, b) => a - b);
    s.pagesRead = Math.min(TOTAL_QURAN_PAGES, s.pagesRead + juzPageCount(juz));
    s.todayPages = s.todayPages + juzPageCount(juz);
  }
  setQuran(s);
  return s;
}

export function khatmaProgressPct(s: QuranState): number {
  return Math.min(100, Math.round((s.pagesRead / TOTAL_QURAN_PAGES) * 100));
}

/* ===================== Ramadan ===================== */
export interface RamadanDay {
  suhoor: boolean;
  iftar: boolean;
  taraweeh: boolean;
  charity: boolean;
  quran: boolean;
  morningAdhkar: boolean;
  eveningAdhkar: boolean;
  istighfar: boolean;
  dua: boolean;
}
export type RamadanLog = Record<string, RamadanDay>;
const RAM_KEY = "salah:ramadan:v1";
export function getRamadanLog(): RamadanLog {
  try { return JSON.parse(localStorage.getItem(RAM_KEY) || "{}"); } catch { return {}; }
}
export function setRamadanLog(l: RamadanLog) {
  try { localStorage.setItem(RAM_KEY, JSON.stringify(l)); } catch {}
}
export function toggleRamadanField(date: string, field: keyof RamadanDay): RamadanLog {
  const l = getRamadanLog();
  l[date] = l[date] || ({} as RamadanDay);
  l[date][field] = !l[date][field];
  setRamadanLog(l);
  return l;
}
