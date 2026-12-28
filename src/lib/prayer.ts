export type PrayerName = "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";
export const PRAYER_NAMES: PrayerName[] = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
export const PRAYER_LABELS: Record<PrayerName, { ar: string; en: string }> = {
  Fajr: { ar: "الفجر", en: "Fajr" },
  Dhuhr: { ar: "الظهر", en: "Dhuhr" },
  Asr: { ar: "العصر", en: "Asr" },
  Maghrib: { ar: "المغرب", en: "Maghrib" },
  Isha: { ar: "العشاء", en: "Isha" },
};

export type CalcMethodId = 5 | 4 | 3 | 2;
export const CALC_METHODS: { id: CalcMethodId; ar: string; en: string }[] = [
  { id: 5, ar: "الهيئة المصرية العامة للمساحة", en: "Egyptian General Authority" },
  { id: 4, ar: "أم القرى (مكة)", en: "Umm al-Qura (Makkah)" },
  { id: 3, ar: "رابطة العالم الإسلامي", en: "Muslim World League" },
  { id: 2, ar: "ISNA (أمريكا الشمالية)", en: "ISNA (North America)" },
];

export type Times = Record<PrayerName, string>; // "HH:mm"

export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseHM(hm: string): { h: number; m: number } {
  const [h, m] = hm.split(":").map(Number);
  return { h, m };
}

export function fmtTime(hm: string, lang: "ar" | "en" = "ar"): string {
  const { h, m } = parseHM(hm);
  const suffix = h >= 12 ? (lang === "ar" ? "م" : "PM") : (lang === "ar" ? "ص" : "AM");
  const h12 = ((h + 11) % 12) + 1;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function nextPrayer(times: Times, now = new Date()): { name: PrayerName; at: Date; remainingMs: number } {
  const today = new Date(now);
  for (const name of PRAYER_NAMES) {
    const { h, m } = parseHM(times[name]);
    const at = new Date(today.getFullYear(), today.getMonth(), today.getDate(), h, m);
    if (at.getTime() > now.getTime()) {
      return { name, at, remainingMs: at.getTime() - now.getTime() };
    }
  }
  // next is tomorrow's Fajr
  const { h, m } = parseHM(times.Fajr);
  const at = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1, h, m);
  return { name: "Fajr", at, remainingMs: at.getTime() - now.getTime() };
}

export function fmtCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

export interface ApiResponse {
  data: {
    timings: Record<string, string>;
    meta: { timezone: string };
  };
}

export async function fetchTimes(
  lat: number,
  lon: number,
  date = new Date(),
  method: CalcMethodId = 5
): Promise<Times> {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  const url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${lat}&longitude=${lon}&method=${method}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch prayer times");
  const json = (await res.json()) as ApiResponse;
  const t = json.data.timings;
  return {
    Fajr: t.Fajr.slice(0, 5),
    Dhuhr: t.Dhuhr.slice(0, 5),
    Asr: t.Asr.slice(0, 5),
    Maghrib: t.Maghrib.slice(0, 5),
    Isha: t.Isha.slice(0, 5),
  };
}

export function getLocation(): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("Geolocation unavailable"));
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      (err) => reject(err),
      { timeout: 10000, maximumAge: 60 * 60 * 1000 }
    );
  });
}

export const REMINDERS = [
  "حان وقت لقاء ربك 🤍",
  "لا تؤخر صلاتك",
  "النجاح يبدأ بالصلاة",
  "صلاتك راحة لقلبك",
  "اجعل الصلاة عادتك اليومية",
];
