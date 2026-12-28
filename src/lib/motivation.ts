export interface DuaItem { ar: string; en: string; }

export const DUAS: DuaItem[] = [
  { ar: "اللهم تقبّل منا صلاتنا، إنك أنت السميع العليم.", en: "O Allah, accept our prayer. You are the All-Hearing, the All-Knowing." },
  { ar: "سبحان الله وبحمده، سبحان الله العظيم.", en: "Glory be to Allah and praise be to Him, Glory to Allah the Magnificent." },
  { ar: "اللهم أعنّي على ذكرك وشكرك وحسن عبادتك.", en: "O Allah, help me to remember You, thank You, and worship You well." },
  { ar: "ربّنا آتنا في الدنيا حسنة وفي الآخرة حسنة وقنا عذاب النار.", en: "Our Lord, grant us good in this world and the next, and protect us from the Fire." },
  { ar: "حسبنا الله ونعم الوكيل.", en: "Allah is sufficient for us, and He is the best Disposer of affairs." },
  { ar: "اللهم اجعلني من المقيمين الصلاة ومن ذريتي.", en: "O Allah, make me steadfast in prayer, and my offspring too." },
  { ar: "لا إله إلا أنت سبحانك إني كنت من الظالمين.", en: "There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers." },
  { ar: "اللهم إني أسألك الهدى والتقى والعفاف والغنى.", en: "O Allah, I ask You for guidance, piety, chastity, and self-sufficiency." },
];

export const MOTIVATIONS: DuaItem[] = [
  { ar: "أحسنت! خطوة جديدة نحو السكينة 🤍", en: "Well done! Another step toward inner peace 🤍" },
  { ar: "صلاتك نور في طريقك ✨", en: "Your prayer is light upon your path ✨" },
  { ar: "كل صلاة تقربك أكثر إلى ربك 🌙", en: "Each prayer brings you closer to your Lord 🌙" },
  { ar: "استمر، الانتظام أجمل من الكمال 🌿", en: "Keep going — consistency is more beautiful than perfection 🌿" },
  { ar: "بارك الله في وقتك وقلبك 💚", en: "May Allah bless your time and your heart 💚" },
];

export function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Gamification
export const XP_PER_PRAYER = 10;
export const XP_FULL_DAY_BONUS = 25;

export function xpForLog(log: Record<string, Record<string, boolean | undefined>>): number {
  let xp = 0;
  for (const day of Object.keys(log)) {
    let dayCount = 0;
    for (const p of ["Fajr","Dhuhr","Asr","Maghrib","Isha"]) {
      if (log[day]?.[p]) { xp += XP_PER_PRAYER; dayCount++; }
    }
    if (dayCount === 5) xp += XP_FULL_DAY_BONUS;
  }
  return xp;
}

// Level curve: level n requires n*100 cumulative XP
export function levelFromXp(xp: number): { level: number; current: number; needed: number; pct: number } {
  let level = 1;
  let remaining = xp;
  while (remaining >= level * 100) { remaining -= level * 100; level++; }
  const needed = level * 100;
  return { level, current: remaining, needed, pct: Math.min(100, Math.round((remaining / needed) * 100)) };
}
