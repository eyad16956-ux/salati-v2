import { PRAYER_NAMES, type PrayerName, PRAYER_LABELS, todayKey } from "./prayer";
import type { PrayerLog } from "./storage";

/* ============ Goals ============ */
export type GoalId = "consistency" | "routine" | "deepen" | "comeback";
export interface Goal { id: GoalId; ar: string; en: string; emoji: string; }
export const GOALS: Goal[] = [
  { id: "consistency", ar: "تحسين انتظام صلاتي", en: "Improve my prayer consistency", emoji: "🎯" },
  { id: "routine",     ar: "بناء روتين روحي يومي",  en: "Build a daily spiritual routine", emoji: "🌿" },
  { id: "deepen",      ar: "تعميق علاقتي بربي",     en: "Deepen my connection with Allah", emoji: "🤍" },
  { id: "comeback",    ar: "العودة بقلب صادق",       en: "Return with a sincere heart",     emoji: "🌙" },
];

/* ============ Mood ============ */
export type MoodId = "calm" | "stressed" | "tired" | "grateful" | "sad" | "anxious";
export interface Mood { id: MoodId; ar: string; en: string; emoji: string; }
export const MOODS: Mood[] = [
  { id: "calm",      ar: "هادئ",   en: "Calm",      emoji: "🤍" },
  { id: "stressed",  ar: "متوتر",  en: "Stressed",  emoji: "😣" },
  { id: "tired",     ar: "متعب",   en: "Tired",     emoji: "😴" },
  { id: "grateful",  ar: "ممتن",   en: "Grateful",  emoji: "🌸" },
  { id: "sad",       ar: "حزين",   en: "Sad",       emoji: "💧" },
  { id: "anxious",   ar: "قلِق",   en: "Anxious",   emoji: "🍃" },
];

export interface DuaItem { ar: string; en: string; }

/* Mood → suggested duas / reminders */
export const MOOD_DUAS: Record<MoodId, DuaItem[]> = {
  calm: [
    { ar: "الحمد لله الذي بنعمته تتم الصالحات.", en: "Praise to Allah by whose grace good deeds are completed." },
    { ar: "اللهم اجعل قلبي ساكناً بذكرك.", en: "O Allah, let my heart rest in Your remembrance." },
  ],
  stressed: [
    { ar: "حسبي الله ونعم الوكيل.", en: "Allah is sufficient for me, and He is the best Disposer of affairs." },
    { ar: "لا حول ولا قوة إلا بالله.", en: "There is no power nor might except with Allah." },
    { ar: "اللهم لا سهل إلا ما جعلته سهلاً.", en: "O Allah, nothing is easy except what You make easy." },
  ],
  tired: [
    { ar: "اللهم أعنّي على ذكرك وشكرك وحسن عبادتك.", en: "O Allah, help me remember You, thank You, and worship You well." },
    { ar: "ربّ يسّر ولا تعسّر.", en: "My Lord, make it easy and do not make it hard." },
  ],
  grateful: [
    { ar: "اللهم لك الحمد كما ينبغي لجلال وجهك وعظيم سلطانك.", en: "O Allah, all praise is due to You as befits Your majesty." },
    { ar: "ربِّ أوزعني أن أشكر نعمتك التي أنعمت عليّ.", en: "My Lord, enable me to be grateful for Your favor upon me." },
  ],
  sad: [
    { ar: "إنما أشكو بثّي وحزني إلى الله.", en: "I only complain of my grief and sorrow to Allah." },
    { ar: "اللهم إني أعوذ بك من الهمّ والحزن.", en: "O Allah, I seek refuge in You from anxiety and sorrow." },
  ],
  anxious: [
    { ar: "ألا بذكر الله تطمئن القلوب.", en: "Verily, in the remembrance of Allah do hearts find rest." },
    { ar: "اللهم اربط على قلبي وثبّتني.", en: "O Allah, fortify my heart and keep me firm." },
  ],
};

/* ============ Daily content engine ============ */
// نصوص الآيات مسحوبة حرفياً (الرسم العثماني) من api.alquran.cloud بنسخة quran-uthmani،
// والترجمة من نسخة en.sahih، بتاريخ 29 ديسمبر 2026. مش من الذاكرة.
// مثال: https://api.alquran.cloud/v1/ayah/2:153/quran-uthmani
// اسم السورة ورقم الآية مكتوبين جوه النص نفسه، فمفيش تغيير في الواجهة.
export const DAILY_AYAHS: DuaItem[] = [
  { ar: "فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا إِنَّ مَعَ ٱلْعُسْرِ يُسْرًۭا (سورة الشرح، الآيتان 5-6)", en: "For indeed, with hardship [will be] ease. Indeed, with hardship [will be] ease. (Surah Ash-Sharh, 5-6)" },
  { ar: "وَلَنَبْلُوَنَّكُم بِشَىْءٍۢ مِّنَ ٱلْخَوْفِ وَٱلْجُوعِ وَنَقْصٍۢ مِّنَ ٱلْأَمْوَٰلِ وَٱلْأَنفُسِ وَٱلثَّمَرَٰتِ ۗ وَبَشِّرِ ٱلصَّٰبِرِينَ (سورة البقرة، الآية 155)", en: "And We will surely test you with something of fear and hunger and a loss of wealth and lives and fruits, but give good tidings to the patient, (Surah Al-Baqara, 155)" },
  { ar: "إِنَّنِىٓ أَنَا ٱللَّهُ لَآ إِلَٰهَ إِلَّآ أَنَا۠ فَٱعْبُدْنِى وَأَقِمِ ٱلصَّلَوٰةَ لِذِكْرِىٓ (سورة طه، الآية 14)", en: "Indeed, I am Allah. There is no deity except Me, so worship Me and establish prayer for My remembrance. (Surah Taa-Haa, 14)" },
  { ar: "وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ ۚ وَمَن يَتَوَكَّلْ عَلَى ٱللَّهِ فَهُوَ حَسْبُهُۥٓ ۚ إِنَّ ٱللَّهَ بَٰلِغُ أَمْرِهِۦ ۚ قَدْ جَعَلَ ٱللَّهُ لِكُلِّ شَىْءٍۢ قَدْرًۭا (سورة الطلاق، الآية 3)", en: "And will provide for him from where he does not expect. And whoever relies upon Allah - then He is sufficient for him. Indeed, Allah will accomplish His purpose. Allah has already set for everything a [decreed] extent. (Surah At-Talaaq, 3)" },
  { ar: "يَٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ ٱسْتَعِينُوا۟ بِٱلصَّبْرِ وَٱلصَّلَوٰةِ ۚ إِنَّ ٱللَّهَ مَعَ ٱلصَّٰبِرِينَ (سورة البقرة، الآية 153)", en: "O you who have believed, seek help through patience and prayer. Indeed, Allah is with the patient. (Surah Al-Baqara, 153)" },
  { ar: "فَٱذْكُرُونِىٓ أَذْكُرْكُمْ وَٱشْكُرُوا۟ لِى وَلَا تَكْفُرُونِ (سورة البقرة، الآية 152)", en: "So remember Me; I will remember you. And be grateful to Me and do not deny Me. (Surah Al-Baqara, 152)" },
  { ar: "يَٰبَنِىَّ ٱذْهَبُوا۟ فَتَحَسَّسُوا۟ مِن يُوسُفَ وَأَخِيهِ وَلَا تَا۟يْـَٔسُوا۟ مِن رَّوْحِ ٱللَّهِ ۖ إِنَّهُۥ لَا يَا۟يْـَٔسُ مِن رَّوْحِ ٱللَّهِ إِلَّا ٱلْقَوْمُ ٱلْكَٰفِرُونَ (سورة يوسف، الآية 87)", en: "O my sons, go and find out about Joseph and his brother and despair not of relief from Allah. Indeed, no one despairs of relief from Allah except the disbelieving people. (Surah Yusuf, 87)" },
];

// مفيش نص حديث منسوب هنا عن قصد: دي معاني عامة من هدي النبوة،
// من غير تنصيص ولا نسبة، لحد ما تتوفر نصوص متحقق منها مع تخريجها.
export const DAILY_HADITHS: DuaItem[] = [
  { ar: "من هدي النبوة: المداومة على العمل القليل أحبّ إلى الله من الكثير المنقطع.", en: "From the Prophet's guidance: steady small deeds are more beloved to Allah than many that are cut off." },
  { ar: "من هدي النبوة: الأعمال تُوزن بنيّاتها، فاجعل نيّتك خالصة لله.", en: "From the Prophet's guidance: deeds are weighed by their intentions, so keep yours sincere for Allah." },
  { ar: "من هدي النبوة: من حُسن إسلام المرء تركه ما لا يعنيه.", en: "From the Prophet's guidance: part of a person's good practice is leaving what does not concern them." },
  { ar: "من هدي النبوة: الكلمة الطيبة صدقة، وبها تُبنى القلوب.", en: "From the Prophet's guidance: a kind word is charity, and hearts are built with it." },
  { ar: "من هدي النبوة: تبسّمك في وجه أخيك صدقة.", en: "From the Prophet's guidance: your smile to your brother is charity." },
  { ar: "من هدي النبوة: لا يكتمل إيمان المرء حتى يحب لأخيه ما يحب لنفسه.", en: "From the Prophet's guidance: faith is not complete until one loves for others what one loves for oneself." },
  { ar: "من هدي النبوة: الدين نصيحة صادقة، فانصح أخاك بلطف.", en: "From the Prophet's guidance: sincere good counsel is part of the religion, so advise gently." },
];

export const DAILY_REMINDERS: DuaItem[] = [
  { ar: "نَفَس واحد بذكر الله يغيّر يومك كله.", en: "One breath of remembrance can shift your whole day." },
  { ar: "صلاة على وقتها = قلب على راحته.", en: "Prayer on time means a heart at rest." },
  { ar: "ابدأ صغيراً، استمر طويلاً.", en: "Start small. Stay consistent." },
  { ar: "ركعتان بخشوع خير من ساعات بغفلة.", en: "Two humble rak'ahs are better than hours of distraction." },
  { ar: "كل خطوة نحو الصلاة هي خطوة نحو السكينة.", en: "Every step toward prayer is a step toward peace." },
  { ar: "لا تقارن نفسك إلا بنفسك بالأمس.", en: "Compare yourself only to who you were yesterday." },
  { ar: "النية الصادقة أول الطريق.", en: "Sincere intention is the first step." },
];

/* Stable "day-of-year" index so the same content shows all day */
function dayIndex(date = new Date()): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}
export function dailyAyah(date = new Date()): DuaItem { return DAILY_AYAHS[dayIndex(date) % DAILY_AYAHS.length]; }
export function dailyHadith(date = new Date()): DuaItem { return DAILY_HADITHS[dayIndex(date) % DAILY_HADITHS.length]; }
export function dailyReminder(date = new Date()): DuaItem { return DAILY_REMINDERS[dayIndex(date) % DAILY_REMINDERS.length]; }

/* ============ Personalized insights ============ */
export interface Insight { ar: string; en: string; }

/** Look at last 30 days and find the prayer the user marks most often. */
export function bestPrayer(log: PrayerLog): { name: PrayerName; rate: number } | null {
  const counts: Record<PrayerName, number> = { Fajr: 0, Dhuhr: 0, Asr: 0, Maghrib: 0, Isha: 0 };
  let totalDays = 0;
  const today = new Date();
  for (let i = 0; i < 30; i++) {
    const d = new Date(today); d.setDate(today.getDate() - i);
    const k = todayKey(d);
    if (!log[k]) continue;
    totalDays++;
    for (const p of PRAYER_NAMES) if (log[k]?.[p]) counts[p]++;
  }
  if (totalDays < 3) return null;
  let best: PrayerName = "Fajr"; let max = -1;
  for (const p of PRAYER_NAMES) if (counts[p] > max) { max = counts[p]; best = p; }
  if (max === 0) return null;
  return { name: best, rate: Math.round((max / totalDays) * 100) };
}

/** Prayer the user misses the most over last 14 days */
export function weakestPrayer(log: PrayerLog): PrayerName | null {
  const counts: Record<PrayerName, number> = { Fajr: 0, Dhuhr: 0, Asr: 0, Maghrib: 0, Isha: 0 };
  let totalDays = 0;
  const today = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(today); d.setDate(today.getDate() - i);
    const k = todayKey(d);
    if (!log[k]) continue;
    totalDays++;
    for (const p of PRAYER_NAMES) if (log[k]?.[p]) counts[p]++;
  }
  if (totalDays < 3) return null;
  let weakest: PrayerName = "Fajr"; let min = Infinity;
  for (const p of PRAYER_NAMES) if (counts[p] < min) { min = counts[p]; weakest = p; }
  return weakest;
}

export function personalizedInsight(log: PrayerLog, goal: GoalId | null, lang: "ar" | "en"): Insight | null {
  const best = bestPrayer(log);
  const weak = weakestPrayer(log);
  const hour = new Date().getHours();

  // Time-of-day greeting always available
  if (best && best.rate >= 70) {
    const name = PRAYER_LABELS[best.name][lang];
    return {
      ar: `أنت أكثر انتظاماً في صلاة ${PRAYER_LABELS[best.name].ar} (${best.rate}%) — ما شاء الله 🤍`,
      en: `You're most consistent at ${name} (${best.rate}%) — MashaAllah 🤍`,
    };
  }
  if (weak && goal === "consistency") {
    return {
      ar: `جرّب التركيز هذا الأسبوع على صلاة ${PRAYER_LABELS[weak].ar} — خطوة صغيرة تُحدث فرقاً.`,
      en: `This week, try focusing on ${PRAYER_LABELS[weak].en} — a small step makes a real difference.`,
    };
  }
  if (goal === "routine") {
    return {
      ar: "روتينك ينمو يوماً بعد يوم. استمر بنفس الإيقاع 🌿",
      en: "Your routine is growing day by day. Keep the rhythm 🌿",
    };
  }
  if (goal === "deepen") {
    return {
      ar: "خذ دقيقة بعد كل صلاة للذكر — يفتح القلب.",
      en: "Take a minute after each prayer for dhikr — it opens the heart.",
    };
  }
  if (goal === "comeback") {
    return {
      ar: "كل صلاة بداية جديدة. الله يحب التوّابين.",
      en: "Every prayer is a fresh start. Allah loves those who return.",
    };
  }
  if (hour < 11) return { ar: "صباح هادئ — ابدأه بنية صادقة.", en: "A calm morning — begin it with sincere intention." };
  if (hour < 17) return { ar: "خذ نَفَساً عميقاً، الصلاة استراحة القلب.", en: "Take a deep breath — prayer is the heart's rest." };
  return { ar: "اختم يومك بذكر الله 🌙", en: "End your day with remembrance of Allah 🌙" };
}

/* ============ Storage ============ */
const GOAL_KEY = "salah:goal:v1";
const MOOD_KEY = "salah:mood:v1"; // { date, mood }

export function getGoal(): GoalId | null {
  try { return (localStorage.getItem(GOAL_KEY) as GoalId | null) || null; } catch { return null; }
}
export function setGoal(g: GoalId) { try { localStorage.setItem(GOAL_KEY, g); } catch {} }

export function getTodayMood(): MoodId | null {
  try {
    const raw = localStorage.getItem(MOOD_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw) as { date: string; mood: MoodId };
    return obj.date === todayKey() ? obj.mood : null;
  } catch { return null; }
}
export function setTodayMood(m: MoodId) {
  try { localStorage.setItem(MOOD_KEY, JSON.stringify({ date: todayKey(), mood: m })); } catch {}
}

export function pickMoodDua(m: MoodId): DuaItem {
  const list = MOOD_DUAS[m];
  return list[Math.floor(Math.random() * list.length)];
}
