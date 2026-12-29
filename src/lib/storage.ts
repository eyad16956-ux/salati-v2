import { PRAYER_NAMES, type PrayerName, todayKey, type CalcMethodId } from "./prayer";

const LOG_KEY = "salah:log:v1";
const SETTINGS_KEY = "salah:settings:v1";
const LOC_KEY = "salah:location:v1";
const TIMES_CACHE = "salah:times:v1";

export type PrayerLog = Record<string, Partial<Record<PrayerName, boolean>>>;

export function getLog(): PrayerLog {
  try { return JSON.parse(localStorage.getItem(LOG_KEY) || "{}"); } catch { return {}; }
}
export function setLog(log: PrayerLog) {
  localStorage.setItem(LOG_KEY, JSON.stringify(log));
}
export function togglePrayer(date: string, name: PrayerName): PrayerLog {
  const log = getLog();
  log[date] = log[date] || {};
  log[date][name] = !log[date][name];
  setLog(log);
  return log;
}
export function dayCompleted(log: PrayerLog, date: string): number {
  const d = log[date] || {};
  return PRAYER_NAMES.filter((p) => d[p]).length;
}
export function streak(log: PrayerLog): number {
  let s = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const k = todayKey(d);
    if (dayCompleted(log, k) === 5) s++;
    else if (i === 0) continue; // today not yet finished — skip
    else break;
  }
  return s;
}

export interface Settings {
  lang: "ar" | "en";
  dark: boolean;
  reminderMinutes: number;
  athanSound: boolean;
  notifications: boolean;
  method: CalcMethodId;
  /** الوضع الرمضاني — بيفضل محفوظ زي ما هو اختاره */
  ramadan: boolean;
}
const DEFAULT_SETTINGS: Settings = {
  lang: "ar",
  dark: false,
  reminderMinutes: 15,
  athanSound: true,
  notifications: false,
  method: 5,
  ramadan: false,
};
export function getSettings(): Settings {
  try { return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") }; }
  catch { return DEFAULT_SETTINGS; }
}
export function setSettings(s: Settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

export interface SavedLocation { lat: number; lon: number; label?: string }
export function getSavedLocation(): SavedLocation | null {
  try { return JSON.parse(localStorage.getItem(LOC_KEY) || "null"); } catch { return null; }
}
export function saveLocation(loc: SavedLocation) {
  localStorage.setItem(LOC_KEY, JSON.stringify(loc));
}

export function getCachedTimes(date: string): any | null {
  try {
    const all = JSON.parse(localStorage.getItem(TIMES_CACHE) || "{}");
    return all[date] || null;
  } catch { return null; }
}
export function setCachedTimes(date: string, times: any) {
  try {
    const all = JSON.parse(localStorage.getItem(TIMES_CACHE) || "{}");
    all[date] = times;
    localStorage.setItem(TIMES_CACHE, JSON.stringify(all));
  } catch {}
}
