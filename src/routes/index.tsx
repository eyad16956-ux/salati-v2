import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell, MapPin, CheckCircle2, Circle, Moon, Sun, Settings as SettingsIcon,
  Calendar, TrendingUp, Flame, Loader2, RefreshCw, Volume2, VolumeX, X, Languages,
  Menu, Shield, Lock, Users, Send, Activity, LogOut, Home as HomeIcon,
  Star, Trophy, Share2, Heart, Sparkles, Target, Smile, BookOpen, Quote, Lightbulb,
  RotateCcw, Save, Plus, Minus, Hand, Trash2, Pause, Info, Sprout, ChevronLeft, ChevronRight,
  CloudCheck, UserRound, Power, Globe2, Compass, BookMarked
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { growthPoints, stageProgress, STAGES } from "@/lib/garden";
import { ASSISTANT_NAME } from "@/lib/assistant-config";
import { assetUrl } from "@/lib/api";
import { ATHAN_STATE_EVENT, playAthan, stopAthan, unlockAthan } from "@/lib/athan";
import { notificationPermission, notifyNow, requestNotificationPermission } from "@/lib/notify";
import { EGYPT_CITIES } from "@/lib/cities";
import { supabase } from "@/integrations/supabase/client";
import { WelcomeScreen } from "@/components/onboarding/WelcomeScreen";
import { BotanicalBackdrop, BrandLogo, LeafBlade, LeafBranch, MosqueSkyline, SproutArt } from "@/components/botanical";
import { TasbihRing, TasbihDigital } from "@/components/tasbih-lux";
import { InstallCard } from "@/components/InstallCard";
import { NextPrayerCard } from "@/components/NextPrayerCard";
import { Crescent, IslamicOrnament, Lantern, RamadanArch } from "@/components/ramadan-art";
import { ramadanSeason } from "@/lib/ramadan";
import { daysToKhatma, getWird, todayPct, wirdDoneToday, worshipStreak, type WirdState } from "@/lib/wird";

function GardenHomeCard({ log, lang }: { log: any; lang: "ar" | "en" }) {
  const { stage, pct, next } = stageProgress(growthPoints(log));
  const s = STAGES[Math.max(0, stage - 1)] ?? STAGES[0];
  return (
    <Link to="/garden" className="relative z-10 mb-4 flex items-center gap-3 rounded-[30px] border border-border bg-card p-5 shadow-[var(--shadow-card)] transition-all hover:bg-accent">
      {lang === "ar"
        ? <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
        : <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground" />}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-black text-foreground">
          {lang === "ar" ? "حديقة الالتزام" : "Consistency Garden"}
        </span>
        <span
          className="relative mt-2 block h-2.5 rounded-full"
          style={{ background: "linear-gradient(to right, rgba(201,164,77,.5), rgba(46,125,95,.42))" }}
        >
          <span className="absolute inset-y-0 right-0 rounded-full" style={{ width: `${Math.round(pct * 100)}%`, background: "var(--leaf-2)" }} />
          <LeafBlade className="absolute -top-[3px] -left-1 h-[18px] w-[18px]" fill="var(--leaf-2)" opacity={1} />
        </span>
        <span className="mt-2 block text-[11px] text-muted-foreground">
          {lang === "ar" ? `المرحلة : ${s.ar}` : `Stage: ${s.en}`}
        </span>
        <span className="mt-1 block text-[11px] text-muted-foreground">
          {next
            ? (lang === "ar" ? `المرحلة التالية : ${next.ar}` : `Next stage: ${next.en}`)
            : (lang === "ar" ? "حديقتك مزهرة بالكامل" : "Fully flourishing")}
        </span>
      </span>
      <span className="flex h-[78px] w-[78px] shrink-0 items-center justify-center rounded-full" style={{ background: "var(--leaf-soft)" }}>
        <SproutArt className="h-11 w-11" />
      </span>
    </Link>
  );
}
import {
  PRAYER_NAMES, PRAYER_LABELS, type PrayerName, type Times,
  fetchTimes, fmtTime, getLocation, nextPrayer, todayKey, REMINDERS,
  CALC_METHODS, type CalcMethodId
} from "@/lib/prayer";
import {
  dayCompleted, getCachedTimes, getLog, getSavedLocation, getSettings,
  saveLocation, setCachedTimes, setSettings as persistSettings,
  togglePrayer, type Settings
} from "@/lib/storage";
import { DUAS, MOTIVATIONS, pickRandom, xpForLog, levelFromXp, type DuaItem } from "@/lib/motivation";
import {
  GOALS, MOODS, type GoalId, type MoodId,
  getGoal, setGoal as persistGoal, getTodayMood, setTodayMood,
  pickMoodDua, dailyAyah, dailyHadith, dailyReminder, personalizedInsight,
} from "@/lib/personalization";
import {
  suggestedDhikr, getDhikr, incDhikr, resetDhikr, saveDhikrSession,
  getCustomDhikr, addCustomDhikr, removeCustomDhikr,
  getQuran, addQuranPages, setQuranGoal, khatmaProgressPct, type QuranGoalKind,
} from "@/lib/companion";
import { hijriInfo, getHijriAdjustment, setHijriAdjustment } from "@/lib/hijri";
import {
  subscribeToPush, unsubscribeFromPush, getExistingPushSubscription,
  loadPrayerPrefs, savePrayerPrefs, updatePushSettings, pushSupported, sendTestPush,
  PRAYER_KEYS, type PrayerPrefs, sendLogState, pullLoggedPrayers,
} from "@/lib/push";
import { syncLog, scheduleLogPush, loadSyncMeta, logDayCount, logStats } from "@/lib/log-sync";
import { LogBackupButtons } from "@/components/LogBackup";
import { scheduleStatsPush, pushMyStats } from "@/lib/social-stats";

function WirdHomeCard({ lang }: { lang: "ar" | "en" }) {
  const [w, setW] = useState<WirdState | null>(null);
  useEffect(() => {
    const refresh = () => setW(getWird());
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  if (!w) return null;
  const ar = lang === "ar";
  const done = wirdDoneToday(w);
  const left = Math.max(0, w.perDay - w.pages);
  return (
    <Link
      to="/mushaf"
      className="relative z-10 mb-4 flex items-center gap-3 rounded-[30px] border border-border bg-card p-4 shadow-[var(--shadow-card)] transition-all hover:bg-accent"
    >
      {ar
        ? <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
        : <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground" />}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="text-[15px] font-black text-foreground">{ar ? "وردي" : "My wird"}</span>
          {w.perDay > 0 && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black ${
                done ? "bg-primary text-primary-foreground" : "bg-gold/20 text-gold"
              }`}
            >
              {done && <CheckCircle2 className="h-3 w-3" />}
              {done ? (ar ? "خلصت" : "Done") : `${w.pages}/${w.perDay}`}
            </span>
          )}
        </span>
        <span className="mt-2 block h-2 overflow-hidden rounded-full" style={{ background: "var(--track)" }}>
          <span
            className="block h-full rounded-full transition-all"
            style={{ width: `${todayPct(w)}%`, background: done ? "var(--leaf-2)" : "var(--gold)" }}
          />
        </span>
        <span className="mt-1.5 block text-[11px] text-muted-foreground">
          {w.perDay === 0
            ? (ar ? "حدد وردك اليومي — ٤ أو ٨ أو ٢٠ صفحة" : "Set your daily portion — 4, 8 or 20 pages")
            : done
              ? (ar
                  ? `خلصت النهاردة · ${w.read} من ٦٠٤ صفحة · فاضل ${daysToKhatma(w)} يوم للختمة`
                  : `Done today · ${w.read}/604 · ${daysToKhatma(w)} days to finish`)
              : (ar
                  ? `باقي ${left} صفحات النهاردة · ${w.read} من ٦٠٤ · فاضل ${daysToKhatma(w)} يوم للختمة`
                  : `${left} pages left today · ${w.read}/604 · ${daysToKhatma(w)} days to finish`)}
        </span>
      </span>
      <span className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full" style={{ background: "var(--leaf-soft)" }}>
        <BookOpen className="h-6 w-6 text-primary" />
      </span>
    </Link>
  );
}

export const Route = createFileRoute("/")({ component: SalahApp });

type Tab = "home" | "tracker" | "dhikr" | "quran" | "calendar" | "settings";

function useSettings(): [Settings, (s: Settings) => void] {
  const [s, setS] = useState<Settings>(() => getSettings());
  useEffect(() => {
    persistSettings(s);
    document.documentElement.classList.toggle("dark", s.dark);
    document.documentElement.classList.toggle("ramadan", !!s.ramadan);
    document.documentElement.lang = s.lang;
    document.documentElement.dir = s.lang === "ar" ? "rtl" : "ltr";
  }, [s]);
  return [s, setS];
}

const T = {
  appName: { ar: "صلاتك", en: "Salah" },
  tagline: { ar: "رفيقك في طاعتك", en: "Your prayer companion" },
  greeting: { ar: "السلام عليكم", en: "Peace be upon you" },
  nextPrayer: { ar: "الصلاة القادمة", en: "Next prayer" },
  remaining: { ar: "باقي على الصلاة", en: "Remaining" },
  iPrayed: { ar: "صليت", en: "I prayed" },
  prayed: { ar: "تمت ✓", en: "Done ✓" },
  todayProgress: { ar: "صلوات اليوم", en: "Today's prayers" },
  streak: { ar: "أيام متتالية", en: "Day streak" },
  thisWeek: { ar: "هذا الأسبوع", en: "This week" },
  home: { ar: "الرئيسية", en: "Home" },
  tracker: { ar: "السجل", en: "Tracker" },
  calendar: { ar: "التقويم", en: "Calendar" },
  settings: { ar: "الإعدادات", en: "Settings" },
  loading: { ar: "جاري تحديد الموقع...", en: "Locating..." },
  refresh: { ar: "تحديث", en: "Refresh" },
  locationNeeded: { ar: "نحتاج إذن الموقع لحساب مواقيت الصلاة بدقة", en: "We need location access for accurate prayer times" },
  enableLocation: { ar: "تفعيل الموقع", en: "Enable location" },
  language: { ar: "اللغة", en: "Language" },
  darkMode: { ar: "الوضع الليلي", en: "Dark mode" },
  athanSound: { ar: "صوت الأذان", en: "Athan sound" },
  notifications: { ar: "الإشعارات", en: "Notifications" },
  reminderTime: { ar: "تذكير قبل الصلاة (دقيقة)", en: "Reminder before prayer (min)" },
  location: { ar: "الموقع", en: "Location" },
  detectLocation: { ar: "تحديد موقعي", en: "Detect my location" },
  weekly: { ar: "تقدمك الأسبوعي", en: "Weekly progress" },
  fullDay: { ar: "يوم مكتمل", en: "Complete" },
  partial: { ar: "جزئي", en: "Partial" },
  missed: { ar: "فائت", en: "Missed" },
  monthly: { ar: "آخر 30 يوماً", en: "Last 30 days" },
  menu: { ar: "القائمة", en: "Menu" },
  enter: { ar: "دخول", en: "Enter" },
  wrongPassword: { ar: "كلمة سر غير صحيحة", en: "Incorrect password" },
  logout: { ar: "تسجيل الخروج", en: "Sign out" },
  calcMethod: { ar: "طريقة حساب المواقيت", en: "Calculation method" },
  registeredUsers: { ar: "المستخدمون المسجلون", en: "Registered users" },
  sendNotification: { ar: "إرسال إشعار", en: "Send notification" },
  appActivity: { ar: "نشاط التطبيق", en: "App activity" },
  systemConfig: { ar: "إعدادات النظام", en: "System configuration" },
  totalPrayers: { ar: "إجمالي الصلوات المسجلة", en: "Total tracked prayers" },
  daysUsed: { ar: "أيام النشاط", en: "Active days" },
  notifTitle: { ar: "عنوان الإشعار", en: "Notification title" },
  notifBody: { ar: "نص الإشعار", en: "Notification body" },
  send: { ar: "إرسال", en: "Send" },
  sent: { ar: "تم الإرسال ✓", en: "Sent ✓" },
  resetData: { ar: "مسح كل بيانات الصلاة", en: "Reset all prayer data" },
  confirmReset: { ar: "هل أنت متأكد؟", en: "Are you sure?" },
  back: { ar: "رجوع", en: "Back" },
  level: { ar: "المستوى", en: "Level" },
  xp: { ar: "نقاط الخبرة", en: "XP" },
  todayGoal: { ar: "هدف اليوم", en: "Today's goal" },
  goalText: { ar: "أكمل الصلوات الخمس", en: "Complete all 5 prayers" },
  shareProgress: { ar: "شارك تقدمك", en: "Share progress" },
  support: { ar: "ادعمنا", en: "Support us" },
  thanks: { ar: "شكراً لدعمك ❤️", en: "Thank you ❤️" },
  supportTitle: { ar: "رسالة دعم", en: "Support message" },
  supportSub: { ar: "اكتب رسالتك وهتتبعت لفريق صلاتك على الإيميل.", en: "Write your message and it goes to the Salati team by email." },
  supportPlaceholder: { ar: "اكتب رسالتك هنا...", en: "Write your message here..." },
  supportSend: { ar: "إرسال الرسالة", en: "Send message" },
  supportSent: { ar: "وصلتنا رسالتك، شكراً لدعمك ❤️", en: "We got your message. Thank you ❤️" },
  supportNeedLogin: { ar: "لازم تسجل دخول الأول عشان نبعت الرسالة من حسابك.", en: "Sign in first so the message can be sent from your account." },
  supportLogin: { ar: "تسجيل الدخول", en: "Sign in" },
  supportFailed: { ar: "مقدرناش نبعت الرسالة، جرّب تاني.", en: "Couldn't send the message, please try again." },
  nameOptional: { ar: "اسمك (اختياري)", en: "Your name (optional)" },
  sendingNow: { ar: "بيتبعت...", en: "Sending..." },
  amazing: { ar: "ما شاء الله!", en: "MashaAllah!" },
  closeBtn: { ar: "إغلاق", en: "Close" },
  shareCopied: { ar: "تم النسخ ✓", en: "Copied ✓" },
  // Personalization
  chooseGoal:    { ar: "ما هدفك الروحي؟",          en: "What's your spiritual goal?" },
  goalSubtitle:  { ar: "سنخصص رحلتك بناءً على هدفك", en: "We'll personalize your journey" },
  saveGoal:      { ar: "حفظ الهدف",                 en: "Save goal" },
  myGoal:        { ar: "هدفي",                       en: "My goal" },
  changeGoal:    { ar: "تغيير",                      en: "Change" },
  // Mood
  howFeel:       { ar: "كيف تشعر الآن؟",            en: "How do you feel right now?" },
  moodSubtitle:  { ar: "سنقترح دعاءً يناسب حالك",    en: "We'll suggest a dua for your moment" },
  todayMood:     { ar: "شعورك اليوم",                en: "Today's mood" },
  moodCheck:     { ar: "مزاجك الآن",                 en: "Mood check" },
  suggestedDua:  { ar: "دعاء مقترح",                 en: "Suggested dua" },
  // Daily content
  todayAyah:     { ar: "آية اليوم",                  en: "Verse of the day" },
  todayHadith:   { ar: "حديث اليوم",                 en: "Hadith of the day" },
  todayReminder: { ar: "تذكير اليوم",                en: "Reminder of the day" },
  insight:       { ar: "ملاحظة لك",                  en: "An insight for you" },
  privacyNote:   { ar: "بياناتك خاصة بك وحدك على هذا الجهاز.", en: "Your data stays private on this device." },
  // Dhikr
  dhikrTitle:    { ar: "عدّاد الذكر",        en: "Dhikr Counter" },
  dhikrToday:    { ar: "ذكر اليوم",          en: "Today's count" },
  dhikrBest:     { ar: "أفضل سلسلة",          en: "Best streak" },
  dhikrSuggested:{ ar: "ذكر مقترح الآن",      en: "Suggested now" },
  dhikrMorning:  { ar: "أذكار الصباح",        en: "Morning dhikr" },
  dhikrEvening:  { ar: "أذكار المساء",        en: "Evening dhikr" },
  dhikrAfter:    { ar: "أذكار بعد الصلاة",    en: "After prayer" },
  reset:         { ar: "تصفير",                en: "Reset" },
  saveSession:   { ar: "حفظ الجلسة",           en: "Save session" },
  saved:         { ar: "تم الحفظ ✓",           en: "Saved ✓" },
  addDhikr:      { ar: "أضف ذكر",              en: "Add dhikr" },
  customDhikr:   { ar: "أذكاري الخاصة",        en: "My custom dhikr" },
  // Tasbih styles
  tasbihCounter: { ar: "عداد عادي",           en: "Counter" },
  tasbihDigital: { ar: "إلكترونية",           en: "Digital" },
  tapToCount:    { ar: "اضغط على الزر للعد",   en: "Tap the button to count" },
  dhikrTextAr:   { ar: "نص الذكر بالعربية",    en: "Dhikr text (Arabic)" },
  dhikrTextEn:   { ar: "ترجمة (اختياري)",       en: "Translation (optional)" },
  dhikrTarget:   { ar: "العدد المستهدف",        en: "Target count" },
  add:           { ar: "إضافة",                 en: "Add" },
  cancel:        { ar: "إلغاء",                 en: "Cancel" },
  // Quran
  quranTitle:    { ar: "تذكير القرآن",         en: "Quran Reminder" },
  quranGoal:     { ar: "هدفي اليومي",           en: "My daily goal" },
  quranToday:    { ar: "قراءتي اليوم",          en: "Read today" },
  quranTotal:    { ar: "إجمالي صفحاتي",         en: "Total pages" },
  quranKhatma:   { ar: "تقدم الختمة",           en: "Khatma progress" },
  quranAddPage:  { ar: "أضف صفحة",              en: "Add page" },
  quranAyah:     { ar: "آية اليوم",              en: "Verse of the day" },
  goalPage:      { ar: "صفحة في اليوم",          en: "1 page / day" },
  goalPartial:   { ar: "جزء صغير يومياً",        en: "Small portion daily" },
  goalKhatma:    { ar: "ختمة كاملة",             en: "Complete khatma" },
  // Ramadan
  ramadanMode:   { ar: "وضع رمضان",              en: "Ramadan Mode" },
  ramadanActive: { ar: "رمضان مبارك 🌙",          en: "Ramadan Mubarak 🌙" },
  iftarIn:       { ar: "باقي على الإفطار",        en: "Iftar in" },
  suhoor:        { ar: "السحور",                  en: "Suhoor" },
  iftar:         { ar: "الإفطار",                 en: "Iftar" },
  ramadanGoals:  { ar: "أهداف اليوم",             en: "Today's goals" },
  hijriDay:      { ar: "اليوم",                    en: "Day" },
  hijriAdjust:   { ar: "ضبط اليوم الهجري",         en: "Hijri day adjustment" },
  hijriAdjustNo: { ar: "بدون تعديل",               en: "No adjustment" },
  hijriDayOff:   { ar: "يوم",                      en: "day" },
  taraweeh:      { ar: "التراويح / القيام",        en: "Taraweeh" },
  charity:       { ar: "صدقة أو معروف",            en: "Charity" },
  ramadanKhatma: { ar: "تقدم ختمة القرآن",         en: "Quran khatma" },
};

function t(key: keyof typeof T, lang: "ar" | "en") { return T[key][lang]; }

const WEEKDAYS_AR = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
const WEEKDAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function useAthanPlaybackState() {
  const [isPlaying, setIsPlaying] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ isPlaying: boolean }>).detail;
      setIsPlaying(!!detail?.isPlaying);
    };
    window.addEventListener(ATHAN_STATE_EVENT, handler);
    return () => window.removeEventListener(ATHAN_STATE_EVENT, handler);
  }, []);
  return isPlaying;
}

function SalahApp() {
  const navigate = useNavigate();
  const [settings, setSettings] = useSettings();
  const lang = settings.lang;

  const [tab, setTab] = useState<Tab>("home");
  const [loc, setLoc] = useState<ReturnType<typeof getSavedLocation>>(null);
  const [times, setTimes] = useState<Times | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [log, setLog] = useState<ReturnType<typeof getLog>>({});
  const [reminderIdx, setReminderIdx] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [motivation, setMotivation] = useState<{ dua: DuaItem; msg: DuaItem; prayer: PrayerName } | null>(null);
  const [shareToast, setShareToast] = useState(false);
  // Personalization state
  const [goal, setGoalState] = useState<GoalId | null>(null);
  const [mood, setMoodState] = useState<MoodId | null>(null);
  const [goalPickerOpen, setGoalPickerOpen] = useState(false);
  const [moodPickerOpen, setMoodPickerOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const athanPlaying = useAthanPlaybackState();
  const [welcomePending, setWelcomePending] = useState(false);

  // شاشة الترحيب: مرة واحدة على الجهاز، ومش بتظهر لأصحاب الجلسة أو البيانات الموجودة
  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    (async () => {
      let hasSession = false;
      try {
        const { data } = await supabase.auth.getSession();
        hasSession = !!data.session;
      } catch {}
      let hasLocalData = false;
      let welcomeDone = true;
      try {
        hasLocalData = !!localStorage.getItem("salah:log:v1") || !!localStorage.getItem("salah:settings:v1");
        welcomeDone = localStorage.getItem("salah:welcome:v1") === "1";
      } catch {}
      if (cancelled) return;
      setWelcomePending(!hasSession && !welcomeDone && !hasLocalData);
    })();
    return () => { cancelled = true; };
  }, []);

  const dismissWelcome = () => {
    try { localStorage.setItem("salah:welcome:v1", "1"); } catch {}
    setWelcomePending(false);
  };

  // Hydrate from localStorage on client only
  useEffect(() => {
    setLoc(getSavedLocation());
    setLog(getLog());
    const g = getGoal();
    setGoalState(g);
    setMoodState(getTodayMood());
    if (!g) setGoalPickerOpen(true); // first-time onboarding
  }, []);

  // نسخ السجلّ على الحساب: لو مفيش حساب مفيش أي طلب شبكة، والتطبيق شغال زي ما هو
  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    void syncLog().then((r) => {
      if (cancelled) return;
      if (r.restored) setLog(r.log);
      // صلوات اتسجلت من زرار الإشعار والتطبيق مقفول — بنضمّها للسجل المحلي.
      void pullLoggedPrayers().then((remote) => {
        const days = Object.keys(remote || {});
        if (cancelled || days.length === 0) return;
        const local = getLog();
        let changed = false;
        for (const d of days) {
          const day = { ...(local[d] || {}) };
          for (const [p, v] of Object.entries(remote[d] || {})) {
            if (v && !day[p as keyof typeof day]) {
              (day as any)[p] = true;
              changed = true;
            }
          }
          if (changed) local[d] = day;
        }
        if (changed) setLog(local);
      });
      // الأرقام اللي على المتصدرين تتحدّث أول ما التطبيق يفتح
      void pushMyStats();
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "TOKEN_REFRESHED") return;
      void syncLog().then((r) => { if (!cancelled) setLog(r.log); });
    });
    return () => { cancelled = true; sub.subscription.unsubscribe(); };
  }, []);

  const handlePickGoal = (g: GoalId) => {
    persistGoal(g); setGoalState(g); setGoalPickerOpen(false);
  };
  const handlePickMood = (m: MoodId) => {
    setTodayMood(m); setMoodState(m); setMoodPickerOpen(false);
    // Surface a mood-matched dua immediately
    const dua = pickMoodDua(m);
    setMotivation({ dua, msg: pickRandom(MOTIVATIONS), prayer: "Fajr" });
  };

  // tick every second
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Auto-request notification permission and unlock audio on first user interaction
  useEffect(() => {
    if (typeof window === "undefined") return;
    let done = false;
    const handler = async () => {
      if (done) return; done = true;
      try {
        if ("Notification" in window && Notification.permission === "default") {
          const perm = await Notification.requestPermission();
          if (perm === "granted") {
            setSettings({ ...settings, notifications: true, athanSound: true });
          }
        }
        // فتح الصوت على نفس عنصر الأذان اللي هيشتغل بعدين
        await unlockAthan();
      } catch {}
      window.removeEventListener("pointerdown", handler);
      window.removeEventListener("keydown", handler);
    };
    window.addEventListener("pointerdown", handler, { once: false });
    window.addEventListener("keydown", handler, { once: false });
    return () => {
      window.removeEventListener("pointerdown", handler);
      window.removeEventListener("keydown", handler);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync existing push subscription with the latest settings/location so
  // the server can keep sending Athan and reminders while the app is closed
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!loc) return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    let cancelled = false;
    (async () => {
      try {
        const existing = await getExistingPushSubscription();
        if (!existing || cancelled) return;
        await subscribeToPush({
          latitude: loc.lat,
          longitude: loc.lon,
          calcMethod: settings.method,
          reminderMinutes: settings.reminderMinutes,
          athanEnabled: settings.athanSound,
          language: settings.lang,
        });
      } catch {}
    })();
    return () => { cancelled = true; };
  }, [loc, settings.method, settings.reminderMinutes, settings.athanSound, settings.lang]);

  // rotate reminders
  useEffect(() => {
    const id = setInterval(() => setReminderIdx((i) => (i + 1) % REMINDERS.length), 8000);
    return () => clearInterval(id);
  }, []);

  const activeDateKey = todayKey(now);

  // fetch times when location/date ready
  useEffect(() => {
    if (!loc) return;
    const key = activeDateKey;
    const cacheKey = `${key}:${settings.method}`;
    const cached = getCachedTimes(cacheKey);
    if (cached) { setTimes(cached); return; }
    setLoading(true);
    fetchTimes(loc.lat, loc.lon, new Date(), settings.method)
      .then((t) => { setTimes(t); setCachedTimes(cacheKey, t); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [loc, settings.method, activeDateKey]);

  // native app: schedule athan on-device for the next 7 days
  useEffect(() => {
    if (!loc) return;
    import("@/lib/native-athan").then((m) =>
      m.scheduleNativeAthan({
        lat: loc.lat, lon: loc.lon, method: settings.method,
        reminderMinutes: settings.reminderMinutes, athan: settings.athanSound, lang: settings.lang,
      })
    ).catch(() => {});
  }, [loc, settings.method, settings.reminderMinutes, settings.athanSound, settings.lang, activeDateKey]);

  const today = activeDateKey;
  const todayDone = dayCompleted(log, today);
  // السلسلة في الرئيسية بتحسب الورد كمان (صلوات خمسة كاملة أو ورد مخلص)
  const currentStreak = useMemo(() => worshipStreak(log), [log, today]);
  const xp = useMemo(() => xpForLog(log as any), [log]);
  const lvl = useMemo(() => levelFromXp(xp), [xp]);

  const handleEnableLocation = async () => {
    setError(null); setLoading(true);
    try {
      const l = await getLocation();
      saveLocation(l); setLoc(l);
    } catch (e: any) {
      setError(lang === "ar" ? "تعذّر الوصول للموقع. يرجى السماح بالوصول." : "Location denied. Please allow access.");
    } finally { setLoading(false); }
  };

  const handlePickCity = (id: string) => {
    const city = EGYPT_CITIES.find((c) => c.id === id);
    if (!city) return;
    const l = { lat: city.lat, lon: city.lon, label: lang === "ar" ? city.ar : city.en };
    saveLocation(l); setLoc(l); setError(null);
  };

  const refresh = async () => {
    if (!loc) return;
    setLoading(true);
    try {
      const t = await fetchTimes(loc.lat, loc.lon, new Date(), settings.method);
      setTimes(t); setCachedTimes(`${todayKey()}:${settings.method}`, t);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  const onToggle = (name: PrayerName) => {
    const wasDone = !!log[today]?.[name];
    const next = togglePrayer(today, name);
    setLog(next);
    void sendLogState(next);
    scheduleLogPush(next);
    scheduleStatsPush();
    if (!wasDone) {
      // show motivation only when marking as completed
      setMotivation({ dua: pickRandom(DUAS), msg: pickRandom(MOTIVATIONS), prayer: name });
    }
  };

  const onShare = async () => {
    const text = lang === "ar"
      ? `🤍 صلاتك\nصلواتي اليوم: ${todayDone}/5\nسلسلتي: ${currentStreak} يوم 🔥\nالمستوى: ${lvl.level}`
      : `🤍 Salah\nToday: ${todayDone}/5 prayers\nStreak: ${currentStreak} days 🔥\nLevel: ${lvl.level}`;
    try {
      if (navigator.share) await navigator.share({ title: "Salah", text });
      else { await navigator.clipboard.writeText(text); setShareToast(true); setTimeout(() => setShareToast(false), 1800); }
    } catch {}
  };

  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-background pb-24">
      <BotanicalBackdrop />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <LeafBranch variant="medium" className="absolute -left-12 bottom-[58px] h-40 w-32" opacity={0.85} />
        <LeafBranch variant="pair" className="absolute -right-5 top-[54%] h-28 w-24" flip opacity={0.8} />
      </div>
      <TopBar
        settings={settings} setSettings={setSettings} loc={loc}
        onRefresh={refresh} loading={loading}
        onOpenMenu={() => setMenuOpen(true)}
      />

      <SideMenu
        open={menuOpen} onClose={() => setMenuOpen(false)} lang={lang}
        onHome={() => { setTab("home"); setMenuOpen(false); }}
        onSettings={() => { setTab("settings"); setMenuOpen(false); }}
        onTracker={() => { setTab("tracker"); setMenuOpen(false); }}
        onQuran={() => { setTab("quran"); setMenuOpen(false); }}
      />

      <main className="relative z-10 mx-auto max-w-2xl px-4 pt-4 pb-[124px]">
        {!loc && <LocationCTA onEnable={handleEnableLocation} onPickCity={handlePickCity} loading={loading} error={error} lang={lang} />}

        {tab === "home" && <div className="px-4"><InstallCard lang={lang} /></div>}
        {tab === "home" && <GardenHomeCard log={log} lang={lang} />}
        {tab === "home" && <WirdHomeCard lang={lang} />}
        {tab === "home" && (
          <HomeView
            times={times} now={now} lang={lang} log={log} today={today} todayDone={todayDone} loc={loc}
            streak={currentStreak} reminder={REMINDERS[reminderIdx]} onToggle={onToggle} loading={loading && !times}
            xp={xp} lvl={lvl} onShare={onShare} onSupport={() => setSupportOpen(true)}
            goal={goal} mood={mood}
            onOpenGoal={() => setGoalPickerOpen(true)}
            onOpenMood={() => setMoodPickerOpen(true)}
            ramadan={!!settings.ramadan}
          />
        )}
        {tab === "tracker" && (
          <TrackerView times={times} log={log} today={today} onToggle={onToggle} lang={lang} todayDone={todayDone} />
        )}
        {tab === "dhikr" && <DhikrView lang={lang} />}
        {tab === "quran" && <QuranView lang={lang} />}
        {tab === "calendar" && <CalendarView log={log} lang={lang} streakDays={currentStreak} xp={xp} lvl={lvl} />}
        {tab === "settings" && (
          <SettingsView settings={settings} setSettings={setSettings} loc={loc} onDetect={handleEnableLocation}
            onLogImported={(next: any) => setLog(next)} />
        )}
      </main>

      <BottomNav tab={tab} setTab={setTab} lang={lang} />

      <MotivationModal data={motivation} onClose={() => setMotivation(null)} lang={lang} />
      <GoalPicker open={goalPickerOpen} onClose={() => setGoalPickerOpen(false)} onPick={handlePickGoal} lang={lang} current={goal} />
      <MoodPicker open={moodPickerOpen} onClose={() => setMoodPickerOpen(false)} onPick={handlePickMood} lang={lang} current={mood} />
      <SupportDialog open={supportOpen} onClose={() => setSupportOpen(false)} lang={lang} />
      {athanPlaying && (
        <button
          onClick={stopAthan}
          className="fixed bottom-24 right-4 z-50 inline-flex items-center gap-2 rounded-full bg-destructive px-4 py-3 text-xs font-bold text-destructive-foreground shadow-lg animate-in fade-in"
        >
          <Pause className="h-4 w-4" />
          {lang === "ar" ? "إيقاف الأذان" : "Stop Athan"}
        </button>
      )}
      {shareToast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-foreground px-4 py-2 text-xs font-bold text-background shadow-lg animate-in fade-in">
          {t("shareCopied", lang)}
        </div>
      )}

      {welcomePending && (
        <WelcomeScreen
          lang={lang}
          onLangChange={(nextLang) => setSettings({ ...settings, lang: nextLang })}
          onSignIn={() => navigate({ to: "/auth", search: {} })}
          onSignUp={() => navigate({ to: "/auth", search: { mode: "signup" } })}
          onGuest={dismissWelcome}
        />
      )}
    </div>
  );
}

/* ---------------- Top bar ---------------- */
function TopBar({ settings, setSettings, loc, onRefresh, loading, onOpenMenu }: any) {
  // Avoid SSR/CSR icon mismatch: render Moon during SSR, swap to actual after mount
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <header className="sticky top-0 z-20 overflow-hidden" style={{ background: "var(--background)" }}>
      <svg aria-hidden="true" viewBox="0 0 390 130" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
        <path d="M0 0 H390 V54 C 300 100 150 108 0 74 Z" fill="var(--leaf-wash)" />
      </svg>
      <LeafBranch variant="pair" className="pointer-events-none absolute -left-3 -top-3 h-24 w-20" opacity={0.6} />
      <LeafBlade className="pointer-events-none absolute -top-6 right-10 h-20 w-20" fill="var(--leaf-3)" opacity={0.22} />
      {/* Mockup order, physical left to right: menu, logo, actions */}
      <div dir="ltr" className="relative mx-auto flex max-w-2xl items-center justify-between gap-2 px-3 py-2.5">
        <button
          onClick={onOpenMenu}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-foreground/10"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <BrandLogo
          name={t("appName", settings.lang)}
          subtitle={settings.lang === "ar" ? "Salati" : t("tagline", settings.lang)}
        />
        <div className="flex shrink-0 items-center gap-1">
          {loc && (
            <button onClick={onRefresh} disabled={loading}
              className="flex h-9 w-9 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-foreground/10 disabled:opacity-50"
              aria-label="Refresh">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          )}
          <button onClick={() => setSettings({ ...settings, dark: !settings.dark })}
            className="flex h-9 w-9 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-foreground/10"
            aria-label="Toggle dark mode">
            {mounted && settings.dark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}

/* ---------------- Location CTA ---------------- */
function LocationCTA({ onEnable, onPickCity, loading, error, lang }: any) {
  const ar = lang === "ar";
  return (
    <div className="mb-4 rounded-3xl p-6 text-center" style={{ background: "#FFFFFF", border: "1px solid rgba(201,164,77,.35)", boxShadow: "0 18px 40px -28px rgba(14,59,46,.45)" }}>
      <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl" style={{ background: "rgba(14,59,46,.07)" }}>
        <MapPin className="h-7 w-7" style={{ color: "#0E3B2E" }} />
      </div>
      <p className="mb-4 text-sm" style={{ color: "#5A6B62" }}>{t("locationNeeded", lang)}</p>
      <button onClick={onEnable} disabled={loading}
        className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition-transform hover:scale-[1.02] disabled:opacity-60"
        style={{ background: "#0E3B2E", color: "#FDF7E7" }}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
        {t("enableLocation", lang)}
      </button>
      {error && <p className="mt-3 text-xs text-destructive">{error}</p>}

      <div className="mt-5 border-t pt-4" style={{ borderColor: "rgba(201,164,77,.3)" }}>
        <p className="mb-2 text-xs font-bold" style={{ color: "#0E3B2E" }}>
          {ar ? "أو اختار محافظتك يدويًا" : "Or pick your governorate"}
        </p>
        <select
          onChange={(e) => { if (e.target.value) onPickCity(e.target.value); }}
          defaultValue=""
          aria-label={ar ? "اختيار المحافظة" : "Pick governorate"}
          className="w-full rounded-2xl px-4 py-3 text-sm font-bold"
          style={{ background: "#FDF7E7", border: "1px solid rgba(201,164,77,.45)", color: "#0E3B2E" }}
        >
          <option value="" disabled>{ar ? "اختار من القائمة" : "Choose from the list"}</option>
          {EGYPT_CITIES.map((c) => (
            <option key={c.id} value={c.id}>{ar ? c.ar : c.en}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

/* ---------------- Home ---------------- */
/* تاريخ الهيرو: بالعربي في الواجهة العربية — اسم اليوم والشهر بالعربي،
   والأرقام زي باقي الشاشة (أرقام لاتينية زي مواقيت الصلاة)، من غير فاصلة. */
function heroDate(d: Date, lang: "ar" | "en"): string {
  if (lang !== "ar") return d.toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" });
  const loc = "ar-EG-u-nu-latn";
  const wd = new Intl.DateTimeFormat(loc, { weekday: "long" }).format(d);
  const dm = new Intl.DateTimeFormat(loc, { day: "numeric", month: "long" }).format(d);
  return `${wd} ${dm}`;
}

function HomeView({ times, now, lang, log, today, todayDone, streak, reminder, onToggle, loading, xp, lvl, onShare, onSupport, goal, mood, onOpenGoal, onOpenMood, loc, ramadan }: any) {
  const next = times ? nextPrayer(times, now) : null;
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dayCompleted = todayDone === 5;
  // Daily content + insight (client-only to avoid hydration drift on time-based logic)
  const ayah = useMemo(() => mounted ? dailyAyah() : null, [mounted]);
  const hadith = useMemo(() => mounted ? dailyHadith() : null, [mounted]);
  const dailyRem = useMemo(() => mounted ? dailyReminder() : null, [mounted]);
  const insight = useMemo(() => mounted ? personalizedInsight(log, goal ?? null, lang) : null, [mounted, log, goal, lang]);
  const goalObj = goal ? GOALS.find(g => g.id === goal) : null;
  const moodObj = mood ? MOODS.find(m => m.id === mood) : null;
  const season = useMemo(() => ramadanSeason(now), [mounted, now.getDate(), now.getMonth(), now.getFullYear()]);
  const navigate = useNavigate();
  return (
    <div className="space-y-4">
      {/* Greeting banner — organic curved top edge, leaves overlapping */}
      <div className="relative -mx-4" style={{ minHeight: 224 }}>
        {ramadan ? (
          <>
            <RamadanArch className="absolute inset-0 h-full w-full" />
            <IslamicOrnament className="pointer-events-none absolute -left-8 top-4 h-36 w-36" opacity={0.16} />
            <Crescent className="pointer-events-none absolute left-4 top-5 h-11 w-11" fill="var(--ram-gold-light)" />
            <Lantern className="pointer-events-none absolute right-3 -top-1 h-24 w-11" />
            <div className="relative px-5 pb-6 pt-[74px] text-right" dir={lang === "ar" ? "rtl" : "ltr"}>
              <div className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[12px] font-black"
                   style={{ background: "rgba(251,245,234,.14)", color: "var(--ram-gold-light)", border: "1px solid rgba(228,201,141,.45)" }}>
                <Sparkles className="h-3.5 w-3.5" />
                {lang === "ar" ? "رمضان كريم" : "Ramadan Kareem"}
              </div>
              <div className="mt-2 text-[26px] font-black leading-tight" style={{ color: "#FBF5EA" }}>
                {mounted
                  ? (season.isNow
                      ? (lang === "ar" ? `اليوم ${season.dayNumber} من رمضان` : `Day ${season.dayNumber} of Ramadan`)
                      : (lang === "ar" ? `باقي ${season.daysUntil} يوم على رمضان` : `${season.daysUntil} days to Ramadan`))
                  : ""}
              </div>
              <div className="mt-1 text-[12px] font-bold" style={{ color: "rgba(251,245,234,.82)" }} dir={lang === "ar" ? "rtl" : "ltr"}>
                {mounted && (() => {
                  const h = hijriInfo(now);
                  if (!h.day) return null;
                  return lang === "ar" ? `${h.weekdayAr} ${h.day} ${h.monthAr} ${h.year} هـ` : `${h.weekdayEn}, ${h.day} ${h.monthEn} ${h.year} AH`;
                })()}
              </div>
              <div className="mt-2 text-[12.5px] font-bold" style={{ color: "var(--ram-gold-light)" }}>
                {lang === "ar" ? "كل عام وأنت بخير — رمضان كريم" : "Wishing you a blessed month"}
              </div>
            </div>
          </>
        ) : (
        <>
        <svg aria-hidden="true" viewBox="0 0 390 224" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id="heroWash" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1A5E46" />
              <stop offset="55%" stopColor="#0E3B2E" />
              <stop offset="100%" stopColor="#0A2A21" />
            </linearGradient>
          </defs>
          <path d="M0 112 C 74 44 188 24 390 68 L390 224 L0 224 Z" fill="url(#heroWash)" />
          <path d="M0 112 C 74 44 188 24 390 68" stroke="#C9A44D" strokeWidth="1.4" fill="none" opacity=".5" />
        </svg>
        <LeafBranch variant="long" className="pointer-events-none absolute -left-4 -top-12 h-[290px] w-[126px]" opacity={0.9} />
        <LeafBlade className="pointer-events-none absolute -right-6 bottom-2 h-24 w-24" fill="#2E7D5F" opacity={0.35} />
        <div className="relative px-5 pb-6 pt-[104px] text-right" dir={lang === "ar" ? "rtl" : "ltr"}>
          <div className="text-[13px]" style={{ color: "rgba(253,247,231,.8)" }}>{t("greeting", lang)}</div>
          <div className="mt-1 text-[29px] font-black leading-tight min-h-[2.4rem]" style={{ color: "#FDF7E7" }} dir={lang === "ar" ? "rtl" : "ltr"}>
            {mounted ? heroDate(now, lang) : ""}
          </div>
          {mounted && (() => {
            const h = hijriInfo(now);
            if (!h.day) return null;
            return (
              <div className="mt-2 flex items-center gap-1.5 text-[12px] font-bold" dir={lang === "ar" ? "rtl" : "ltr"} style={{ color: "#E6C87C" }}>
                <Calendar className="h-3.5 w-3.5" strokeWidth={2} />
                <span>
                  {lang === "ar"
                    ? `${h.weekdayAr} ${h.day} ${h.monthAr} ${h.year} هـ`
                    : `${h.weekdayEn}, ${h.day} ${h.monthEn} ${h.year} AH`}
                </span>
              </div>
            );
          })()}
        </div>
        </>
        )}
      </div>

      {mounted && !ramadan && <QiblaCompass lat={loc?.lat ?? 30.0444} lon={loc?.lon ?? 31.2357} approx={!loc} lang={lang} />}

      {/* Next prayer hero — same card, Ramadan dress when the mode is on */}
      <NextPrayerCard times={times} now={now} lang={lang} loading={loading} ramadan={!!ramadan} />

      {ramadan && (
        <div className="grid grid-cols-2 gap-3">
          {[
            { key: "imsakiya", icon: Calendar, ar: "إمساكية رمضان", en: "Imsakiya" },
            { key: "khatma", icon: BookOpen, ar: "ختمة القرآن", en: "Quran khatma" },
            { key: "challenges", icon: Trophy, ar: "تحديات رمضان", en: "Challenges" },
            { key: "ayah", icon: Sparkles, ar: "آية ودعاء اليوم", en: "Verse & dua" },
          ].map((x) => (
            <button
              key={x.key}
              onClick={() => navigate({ to: "/ramadan", hash: x.key })}
              className="ram-tile flex items-center justify-between gap-2 px-4 py-4 text-start"
            >
              <span className="text-[12.5px] font-black" style={{ color: "var(--ram-ink, var(--foreground))" }}>
                {lang === "ar" ? x.ar : x.en}
              </span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: "var(--ram-lav, var(--primary-soft))", color: "var(--ram-on-lav, var(--primary))" }}>
                <x.icon className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} />
              </span>
            </button>
          ))}
        </div>
      )}

      {/* في رمضان: القبلة بتنزل بعد كارت الصلاة القادمة والأربع كروت */}
      {mounted && ramadan && <QiblaCompass lat={loc?.lat ?? 30.0444} lon={loc?.lon ?? 31.2357} approx={!loc} lang={lang} />}

      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={CheckCircle2} value={`${todayDone}/5`} label={t("todayProgress", lang)} />
        <StatCard icon={Flame} value={String(streak)} label={t("streak", lang)} accent />
      </div>

      {/* Level / XP */}
      <div className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gold/15 text-gold">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">{t("level", lang)}</div>
              <div className="text-lg font-black text-foreground">Lv. {lvl.level}</div>
            </div>
          </div>
          <div className="text-end">
            <div className="text-xs text-muted-foreground">{t("xp", lang)}</div>
            <div className="text-sm font-bold text-primary">{xp} XP</div>
          </div>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full" style={{ background: "var(--track)" }}>
          <div className="h-full rounded-full bg-gradient-to-r from-primary to-gold transition-all" style={{ width: `${lvl.pct}%` }} />
        </div>
        <div className="mt-1 text-end text-[10px] text-muted-foreground">{lvl.current}/{lvl.needed} XP</div>
      </div>

      {/* Today's goal */}
      <div className={`rounded-3xl border p-5 transition-all ${dayCompleted ? "border-primary surface-soft" : "border-gold/30 surface-gold"}`}>
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 items-center justify-center rounded-2xl ${dayCompleted ? "bg-primary text-primary-foreground" : "bg-gold/20 text-gold"}`}>
            {dayCompleted ? <Sparkles className="h-5 w-5" /> : <Target className="h-5 w-5" />}
          </div>
          <div className="flex-1">
            <div className="text-xs text-muted-foreground">{t("todayGoal", lang)}</div>
            <div className="text-sm font-bold text-foreground">
              {dayCompleted ? t("amazing", lang) : t("goalText", lang)}
            </div>
          </div>
          <div className="text-end font-mono text-sm font-bold text-foreground">{todayDone}/5</div>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full" style={{ background: "var(--track)" }}>
          <div className="h-full bg-primary transition-all" style={{ width: `${(todayDone / 5) * 100}%` }} />
        </div>
      </div>

      {/* Reminder */}
      <div className="flex items-center gap-3 rounded-2xl border border-gold/30 surface-gold p-4 text-right">
        <Heart className="h-6 w-6 shrink-0" style={{ color: "var(--leaf-2)" }} strokeWidth={1.8} />
        <p className="flex-1 text-sm font-medium text-foreground/90">{reminder}</p>
      </div>

      {/* Personalized insight */}
      {insight && (
        <div className="flex items-start gap-3 rounded-2xl border border-primary/25 surface-soft p-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Lightbulb className="h-4 w-4" />
          </div>
          <div className="flex-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-primary">{t("insight", lang)}</div>
            <p className="mt-0.5 text-sm font-medium leading-relaxed text-foreground">{lang === "ar" ? insight.ar : insight.en}</p>
          </div>
        </div>
      )}

      {/* Goal + Mood quick row */}
      <div className="grid grid-cols-2 gap-3">
        <button onClick={onOpenGoal}
          className="flex flex-col items-start gap-1 rounded-2xl border border-border bg-card p-4 text-start transition-transform hover:scale-[1.02]">
          <div className="flex w-full items-center justify-between">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Target className="h-4 w-4" />
            </span>
            <span className="text-[10px] font-bold text-primary">{t("changeGoal", lang)}</span>
          </div>
          <div className="text-[10px] text-muted-foreground">{t("myGoal", lang)}</div>
          <div className="line-clamp-2 text-xs font-bold text-foreground">
            {goalObj ? `${goalObj.emoji} ${lang === "ar" ? goalObj.ar : goalObj.en}` : t("chooseGoal", lang)}
          </div>
        </button>
        <button onClick={onOpenMood}
          className="flex flex-col items-start gap-1 rounded-2xl border border-gold/30 surface-gold p-4 text-start transition-transform hover:scale-[1.02]">
          <div className="flex w-full items-center justify-between">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold/20 text-gold">
              <Smile className="h-4 w-4" />
            </span>
            <span className="text-[10px] font-bold text-gold">{t("moodCheck", lang)}</span>
          </div>
          <div className="text-[10px] text-muted-foreground">{t("todayMood", lang)}</div>
          <div className="text-xs font-bold text-foreground">
            {moodObj ? `${moodObj.emoji} ${lang === "ar" ? moodObj.ar : moodObj.en}` : t("howFeel", lang)}
          </div>
        </button>
      </div>

      {/* Daily content engine: Ayah, Hadith, Reminder */}
      {mounted && (
        <div className="space-y-3">
          {ayah && <DailyCard icon={BookOpen} title={t("todayAyah", lang)} item={ayah} lang={lang} accent="primary" />}
          {hadith && <DailyCard icon={Quote} title={t("todayHadith", lang)} item={hadith} lang={lang} accent="gold" />}
          {dailyRem && <DailyCard icon={Sparkles} title={t("todayReminder", lang)} item={dailyRem} lang={lang} accent="primary" />}
        </div>
      )}

      {/* Prayer list */}
      {times && (
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-card)]">
          {PRAYER_NAMES.map((p, i) => {
            const done = log[today]?.[p];
            const isNext = next?.name === p;
            return (
              <div key={p}
                className={`flex items-center justify-between px-5 py-4 ${i > 0 ? "border-t border-border" : ""} ${isNext ? "surface-soft" : ""}`}>
                <div className="flex items-center gap-3 font-mono text-sm tabular-nums text-muted-foreground">
                  {fmtTime(times[p], lang)}
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className={`text-base font-bold ${isNext ? "text-primary" : "text-foreground"}`}>
                      {PRAYER_LABELS[p as PrayerName][lang as "ar" | "en"]}
                    </div>
                  </div>
                  <button onClick={() => onToggle(p)}
                    className={`flex h-9 w-9 items-center justify-center rounded-full transition-all ${
                      done ? "bg-primary text-primary-foreground" : "border-2 border-border text-muted-foreground hover:border-primary"
                    }`}
                    aria-label={`Mark ${p}`}>
                    {done ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Share / Support actions */}
      <div className="grid grid-cols-2 gap-3 pb-2">
        <button onClick={onShare} className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-bold text-foreground transition-transform hover:scale-[1.02]">
          <Share2 className="h-4 w-4 text-primary" /> {t("shareProgress", lang)}
        </button>
        <button onClick={onSupport} className="flex items-center justify-center gap-2 rounded-2xl border border-gold/40 surface-gold px-4 py-3 text-sm font-bold text-foreground transition-transform hover:scale-[1.02]">
          <Heart className="h-4 w-4 text-gold" /> {t("support", lang)}
        </button>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, value, label, accent }: any) {
  return (
    <div className={`rounded-2xl border p-4 text-center ${accent ? "border-gold/30 surface-gold" : "border-border bg-card"}`}>
      <Icon className={`mx-auto mb-1 h-5 w-5 ${accent ? "text-gold" : "text-primary"}`} />
      <div className="text-2xl font-black text-foreground">{value}</div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
    </div>
  );
}

/* ---------------- Tracker ---------------- */
function TrackerView({ times, log, today, onToggle, lang, todayDone }: any) {
  return (
    <div className="space-y-4 pt-2">
      <div className="rounded-3xl border border-border bg-card p-6 text-center shadow-[var(--shadow-card)]">
        <div className="text-sm text-muted-foreground">{t("todayProgress", lang)}</div>
        <div className="my-3 text-6xl font-black text-primary">{todayDone}<span className="text-2xl text-muted-foreground">/5</span></div>
        <div className="mx-auto h-2 w-full max-w-xs overflow-hidden rounded-full bg-secondary">
          <div className="h-full bg-primary transition-all" style={{ width: `${(todayDone / 5) * 100}%` }} />
        </div>
      </div>

      <div className="space-y-2">
        {PRAYER_NAMES.map((p) => {
          const done = log[today]?.[p];
          const time = times?.[p];
          return (
            <button key={p} onClick={() => onToggle(p)}
              className={`flex w-full items-center justify-between rounded-2xl border p-5 text-right transition-all ${
                done ? "border-primary surface-soft" : "border-border bg-card hover:border-primary/50"
              }`}>
              <div className="flex items-center gap-3 font-mono text-sm text-muted-foreground tabular-nums">
                {time ? fmtTime(time, lang) : "—"}
              </div>
              <div className="flex items-center gap-3">
                <div>
                  <div className="text-lg font-bold text-foreground">{PRAYER_LABELS[p as PrayerName][lang as "ar" | "en"]}</div>
                  <div className={`text-xs ${done ? "text-primary" : "text-muted-foreground"}`}>
                    {done ? t("prayed", lang) : t("iPrayed", lang)}
                  </div>
                </div>
                <div className={`flex h-12 w-12 items-center justify-center rounded-full ${
                  done ? "bg-primary text-primary-foreground" : "border-2 border-border"
                }`}>
                  {done ? <CheckCircle2 className="h-6 w-6" /> : <Circle className="h-6 w-6 text-muted-foreground" />}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- Calendar ---------------- */
function CalendarView({ log, lang, streakDays, xp, lvl }: any) {
  // last 30 days grid
  const days = useMemo(() => {
    const arr: { date: string; count: number; d: Date }[] = [];
    const today = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const k = todayKey(d);
      arr.push({ date: k, d, count: dayCompleted(log, k) });
    }
    return arr;
  }, [log]);

  // weekly bars (last 7 days)
  const week = days.slice(-7);
  const labels = lang === "ar" ? WEEKDAYS_AR : WEEKDAYS_EN;
  const monthlyTotal = days.reduce((a: number, b: any) => a + b.count, 0);
  const fullDays = days.filter((d: any) => d.count === 5).length;

  return (
    <div className="space-y-4 pt-2">
      <div className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold text-foreground">{t("weekly", lang)}</h3>
          <div className="flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 text-xs font-bold text-gold">
            <Flame className="h-3.5 w-3.5" /> {streakDays} {t("streak", lang)}
          </div>
        </div>
        {week.every((d: any) => d.count === 0) ? (
          <div className="rounded-2xl border border-dashed border-border px-4 py-6 text-center text-xs leading-relaxed text-muted-foreground">
            {lang === "ar" ? "لسه مفيش بيانات الأسبوع ده — أول صلاة تسجّلها هتظهر هنا" : "No data this week yet — your first logged prayer shows up here"}
          </div>
        ) : (
        <div className="flex h-40 items-end justify-between gap-2">
          {week.map((dd) => {
            const pct = (dd.count / 5) * 100;
            return (
              <div key={dd.date} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="text-[10px] font-bold text-foreground">{dd.count}</div>
                <div className="flex w-full flex-1 items-end overflow-hidden rounded-lg bg-secondary">
                  <div className={`w-full rounded-lg transition-all ${dd.count === 5 ? "bg-primary" : dd.count > 0 ? "bg-gold" : "bg-border"}`}
                       style={{ height: `${Math.max(pct, 6)}%` }} />
                </div>
                <div className="text-[10px] text-muted-foreground">{labels[dd.d.getDay()]}</div>
              </div>
            );
          })}
        </div>
        )}
      </div>

      <div className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
        <h3 className="mb-4 text-base font-bold text-foreground">{t("monthly", lang)}</h3>
        <div className="mb-4 grid grid-cols-3 gap-2">
          <Stat value={String(monthlyTotal)} label={lang === "ar" ? "صلوات" : "Prayers"} />
          <Stat value={String(fullDays)} label={lang === "ar" ? "أيام كاملة" : "Full days"} />
          <Stat value={`Lv ${lvl?.level ?? 1}`} label={`${xp ?? 0} XP`} />
        </div>
        <div className="grid grid-cols-10 gap-1.5">
          {days.map((dd) => (
            <div key={dd.date}
              title={`${dd.date}: ${dd.count}/5`}
              className={`aspect-square rounded-md ${
                dd.count === 5 ? "bg-primary" : dd.count >= 3 ? "bg-primary/60" : dd.count > 0 ? "bg-gold/60" : "bg-secondary"
              }`} />
          ))}
        </div>
        <div className="mt-4 flex items-center justify-center gap-4 text-[11px] text-muted-foreground">
          <Legend color="bg-primary" label={t("fullDay", lang)} />
          <Legend color="bg-gold/60" label={t("partial", lang)} />
          <Legend color="bg-secondary" label={t("missed", lang)} />
        </div>
      </div>
    </div>
  );
}
function Legend({ color, label }: any) {
  return <div className="flex items-center gap-1.5"><span className={`h-3 w-3 rounded ${color}`} /> {label}</div>;
}

/* ---------------- Test Athan Button ---------------- */
function TestAthanButton({ lang }: { lang: "ar" | "en" }) {
  const isPlaying = useAthanPlaybackState();
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    if (isPlaying) {
      stopAthan();
      return;
    }
    if (loading) return;
    setLoading(true);
    try { await playAthan(); }
    finally { setLoading(false); }
  };

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className={`inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-[11px] font-bold transition-colors ${
        isPlaying
          ? "border-destructive/40 text-destructive hover:bg-destructive/10"
          : "text-foreground/80 hover:bg-secondary"
      } disabled:opacity-60`}
    >
      {isPlaying ? (
        <>
          <Pause className="h-3 w-3" />
          {lang === "ar" ? "وقف" : "Stop"}
        </>
      ) : (
        <>
          {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Volume2 className="h-3 w-3" />}
          {loading ? (lang === "ar" ? "تشغيل..." : "Playing...") : (lang === "ar" ? "اختبر الأذان" : "Test Athan")}
        </>
      )}
    </button>
  );
}

/* ---------------- Settings ---------------- */
function SettingsView({ settings, setSettings, loc, onDetect, onLogImported }: any) {
  const { lang } = settings;
  return (
    <div className="space-y-3 pt-2">
      <Row icon={Languages} label={t("language", lang)}>
        <div className="flex gap-1 rounded-full bg-secondary p-1">
          {(["ar", "en"] as const).map((l) => (
            <button key={l} onClick={() => setSettings({ ...settings, lang: l })}
              className={`rounded-full px-4 py-1 text-xs font-bold ${settings.lang === l ? "bg-primary text-primary-foreground" : "text-foreground/60"}`}>
              {l === "ar" ? "العربية" : "English"}
            </button>
          ))}
        </div>
      </Row>

      <Row icon={settings.dark ? Sun : Moon} label={t("darkMode", lang)}>
        <Toggle on={settings.dark} onChange={(v) => setSettings({ ...settings, dark: v })} />
      </Row>

      <Row icon={Crescent as any} label={lang === "ar" ? "الوضع الرمضاني" : "Ramadan Mode"}>
        <div className="flex items-center gap-2">
          <button onClick={() => setSettings({ ...settings, ramadan: true })}
            className="rounded-full px-3 py-1 text-[10px] font-bold"
            style={{ background: "var(--ram-lav, #EFE6F4)", color: "var(--ram-on-lav, #392456)" }}>
            {lang === "ar" ? "الشاشة" : "Open"}
          </button>
          <Toggle on={!!settings.ramadan} onChange={(v) => setSettings({ ...settings, ramadan: v })} />
        </div>
      </Row>

      <Row icon={settings.athanSound ? Volume2 : VolumeX} label={t("athanSound", lang)}>
        <div className="flex items-center gap-2">
          <TestAthanButton lang={lang} />
          <Toggle on={settings.athanSound} onChange={(v) => setSettings({ ...settings, athanSound: v })} />
        </div>
      </Row>

      <Row icon={Bell} label={t("notifications", lang)}>
        <Toggle on={settings.notifications} onChange={async (v) => {
          if (v) {
            const perm = await requestNotificationPermission();
            setSettings({ ...settings, notifications: perm === "granted" });
          } else setSettings({ ...settings, notifications: v });
        }} />
      </Row>

      <NotificationStatusRow lang={lang} onGranted={() => setSettings({ ...settings, notifications: true })} />

      <BackgroundPushRow settings={settings} loc={loc} />

      <Row icon={Bell} label={t("reminderTime", lang)}>
        <select value={settings.reminderMinutes}
          onChange={(e) => setSettings({ ...settings, reminderMinutes: Number(e.target.value) })}
          className="rounded-full border border-border bg-background px-3 py-1.5 text-sm font-bold">
          {[10, 15, 20, 30].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </Row>

      <Row icon={MapPin} label={t("location", lang)}>
        <button onClick={onDetect} className="rounded-full bg-primary px-4 py-1.5 text-xs font-bold text-primary-foreground">
          {loc ? (
            <span className="flex flex-col items-end leading-tight">
              <span>{loc.label || (lang === "ar" ? "موقعك الحالي" : "Current location")}</span>
              <span className="text-[10px] font-normal opacity-70" dir="ltr">{loc.lat.toFixed(2)}, {loc.lon.toFixed(2)}</span>
            </span>
          ) : t("detectLocation", lang)}
        </button>
      </Row>

      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Calendar className="h-4 w-4" />
          </div>
          <span className="text-sm font-medium text-foreground">{t("calcMethod", lang)}</span>
        </div>
        <select
          value={settings.method}
          onChange={(e) => setSettings({ ...settings, method: Number(e.target.value) as CalcMethodId })}
          className="mt-3 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs font-bold text-foreground"
        >
          {CALC_METHODS.map((m) => (
            <option key={m.id} value={m.id}>{lang === "ar" ? m.ar : m.en}</option>
          ))}
        </select>
      </div>

      <LogSyncRow lang={lang} onImported={onLogImported} />
      <HijriAdjustRow lang={lang} />
    </div>
  );
}

function LogSyncRow({ lang, onImported }: { lang: "ar" | "en"; onImported?: (log: any) => void }) {
  const [signedIn, setSignedIn] = useState(false);
  const [days, setDays] = useState(0);
  const [last, setLast] = useState<string | undefined>(undefined);

  useEffect(() => {
    let cancel = false;
    (async () => {
      let has = false;
      try {
        const { data } = await supabase.auth.getSession();
        has = !!data.session;
      } catch {}
      if (cancel) return;
      setSignedIn(has);
      setDays(logDayCount(getLog()));
      setLast(loadSyncMeta().lastPush);
    })();
    return () => { cancel = true; };
  }, []);

  const dayLabel = days === 1 ? (lang === "ar" ? "يوم واحد" : "1 day") : `${days} ${lang === "ar" ? "يوم" : "days"}`;
  const when = last ? new Date(last) : null;
  const stamp = when
    ? when.toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "short" }) +
      " · " + when.toLocaleTimeString(lang === "ar" ? "ar-EG" : "en-GB", { hour: "2-digit", minute: "2-digit" })
    : null;

  const state = !signedIn
    ? (lang === "ar" ? "محفوظ على هذا الجهاز فقط" : "Saved on this device only")
    : stamp
      ? (lang === "ar" ? `محفوظ في حسابك · ${stamp}` : `Saved to your account · ${stamp}`)
      : (lang === "ar" ? "محفوظ في حسابك" : "Saved to your account");

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <CloudCheck className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <div className="text-sm font-medium text-foreground">{lang === "ar" ? "سجلّ الصلوات" : "Prayer log"}</div>
          <div className="text-[11px] text-muted-foreground">{dayLabel} · {state}</div>
        </div>
      </div>
      {!signedIn && (
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
          {lang === "ar"
            ? "سجّل الدخول مرة واحدة، وكل اللي سجّلته يترفع على حسابك ويرجع لك لو غيّرت الجهاز."
            : "Sign in once and everything you logged is saved to your account and comes back on a new device."}
        </p>
      )}
      <LogBackupButtons
        lang={lang}
        onImported={(next) => {
          setDays(logStats(next).days);
          setLast(loadSyncMeta().lastPush);
          onImported?.(next);
        }}
      />
    </div>
  );
}

function HijriAdjustRow({ lang }: { lang: "ar" | "en" }) {
  const [adj, setAdj] = useState(0);
  useEffect(() => { setAdj(getHijriAdjustment()); }, []);
  const change = (v: number) => { setHijriAdjustment(v); setAdj(v); };
  return (
    <Row icon={Calendar} label={t("hijriAdjust", lang)}>
      <select value={adj} onChange={(e) => change(Number(e.target.value))}
        className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-bold">
        {[-2, -1, 0, 1, 2].map((n) => (
          <option key={n} value={n}>
            {n === 0 ? t("hijriAdjustNo", lang) : `${n > 0 ? "+" : ""}${n} ${t("hijriDayOff", lang)}`}
          </option>
        ))}
      </select>
    </Row>
  );
}
function Row({ icon: Icon, label, children }: any) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <Icon className="h-4 w-4" />
        </div>
        <span className="text-sm font-medium text-foreground">{label}</span>
      </div>
      {children}
    </div>
  );
}
function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)}
      className={`relative h-6 w-11 rounded-full transition-colors ${on ? "bg-primary" : "bg-border"}`}
      aria-pressed={on}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-0.5" : "left-[calc(100%-1.375rem)]"}`} />
    </button>
  );
}

/* ---------------- Bottom nav ---------------- */
function BottomNav({ tab, setTab, lang }: { tab: Tab; setTab: (t: Tab) => void; lang: "ar" | "en" }) {
  const navigate = useNavigate();
  const items: { id: Tab | "assistant"; icon: any; label: string; onClick?: () => void }[] = [
    { id: "home", icon: HomeIcon, label: t("home", lang) },
    { id: "dhikr", icon: Hand, label: t("dhikrTitle", lang) },
    { id: "assistant", icon: Sparkles, label: lang === "ar" ? ASSISTANT_NAME : "Bayan", onClick: () => navigate({ to: "/assistant" }) },
    { id: "calendar", icon: Calendar, label: t("calendar", lang) },
    { id: "settings", icon: SettingsIcon, label: t("settings", lang) },
  ];
  return (
    <nav className="fixed bottom-4 left-1/2 z-30 h-[66px] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-[26px] p-1.5 backdrop-blur-xl" style={{ background: "var(--card)", border: "1px solid var(--border)", boxShadow: "0 18px 40px -22px rgba(14,59,46,.45)" }}>
      <div className="flex h-full items-stretch justify-around gap-1">
        {items.map((it) => {
          const active = tab === it.id;
          return (
            <button key={it.id} onClick={() => it.onClick ? it.onClick() : setTab(it.id as Tab)}
              className="flex flex-1 flex-col items-center justify-center gap-1 overflow-hidden px-1 transition-all">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full transition-all"
                style={active
                  ? { background: "var(--primary)", color: "var(--primary-foreground)", boxShadow: "0 8px 16px -8px rgba(14,59,46,.75)" }
                  : { color: "var(--muted-foreground)" }}>
                <it.icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.7} />
              </span>
              <span className="w-full truncate text-center text-[10px] font-bold leading-none"
                style={{ color: active ? "var(--primary)" : "var(--muted-foreground)" }}>{it.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/* ---------------- Side menu ---------------- */

function SideMenu({ open, onClose, lang, onHome, onSettings, onTracker, onQuran }: any) {
  const isRtl = lang === "ar";
  const navigate = useNavigate();

  // While the menu is open the page behind must not scroll: on a phone the
  // list is taller than the screen, and the drag used to leak through to the
  // page underneath instead of moving the menu.
  useEffect(() => {
    if (!open) return;
    const body = document.body;
    const prev = body.style.overflow;
    body.style.overflow = "hidden";
    return () => { body.style.overflow = prev; };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-in fade-in" onClick={onClose} />
      <aside
        className={`absolute top-0 ${isRtl ? "right-0" : "left-0"} flex h-full max-h-[100dvh] w-72 flex-col overflow-hidden bg-card border-${isRtl ? "l" : "r"} border-border p-5 pb-0 shadow-2xl animate-in ${isRtl ? "slide-in-from-right" : "slide-in-from-left"}`}
        style={{ overscrollBehavior: "contain" }}
      >
        <div className="mb-6 flex shrink-0 items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-soft">
              <Moon className="h-5 w-5 text-primary" />
            </div>
            <div className="text-base font-black text-primary">{t("menu", lang)}</div>
          </div>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-accent" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        <nav
          className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-contain pb-5"
          style={{ overscrollBehavior: "contain", WebkitOverflowScrolling: "touch", touchAction: "pan-y" }}
        >
          <MenuItem icon={HomeIcon} label={t("home", lang)} onClick={onHome} />
          <MenuItem icon={Crescent as any} label={lang === "ar" ? "رمضان كريم" : "Ramadan Mode"} highlight onClick={() => { onClose(); navigate({ to: "/ramadan" }); }} />
          <MenuItem icon={CheckCircle2} label={t("tracker", lang)} onClick={onTracker} />
          <MenuItem icon={BookOpen} label={lang === "ar" ? "المصحف" : "Mushaf"} onClick={() => { onClose(); navigate({ to: "/mushaf" }); }} />
          <MenuItem icon={BookMarked} label={lang === "ar" ? "رحلات" : "Journeys"} onClick={() => { onClose(); navigate({ to: "/rihlat" }); }} />
          <MenuItem icon={BookOpen} label={t("quranTitle", lang)} onClick={onQuran} />
          <MenuItem icon={SettingsIcon} label={t("settings", lang)} onClick={onSettings} />
          <MenuItem icon={UserRound} label={lang === "ar" ? "حسابي" : "My account"} onClick={() => { onClose(); navigate({ to: "/account" }); }} />
          <MenuItem icon={Sprout} label={lang === "ar" ? "حديقتي" : "My Garden"} onClick={() => { onClose(); navigate({ to: "/garden" }); }} />
          <MenuItem icon={Users} label={lang === "ar" ? "مجتمع" : "Community"} onClick={() => { onClose(); navigate({ to: "/social" }); }} />
          <MenuItem icon={Globe2} label={lang === "ar" ? "الأذان بيلف الأرض" : "Adhan around the world"} onClick={() => { onClose(); navigate({ to: "/athan-world" }); }} />
          <MenuItem icon={Sparkles} label={lang === "ar" ? ASSISTANT_NAME : "AI Assistant"} onClick={() => { onClose(); navigate({ to: "/assistant" }); }} />
          <MenuItem icon={Info} label={lang === "ar" ? "من نحن" : "About Us"} onClick={() => { onClose(); navigate({ to: "/about" }); }} />
        </nav>
      </aside>
    </div>
  );
}

function MenuItem({ icon: Icon, label, onClick, badge, highlight }: any) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center justify-between rounded-2xl border p-3 text-start transition-all ${
        highlight ? "border-gold/40 surface-gold hover:bg-gold/15" : "border-border bg-background hover:bg-accent"
      }`}
    >
      <span className="flex items-center gap-3">
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${highlight ? "bg-gold/20 text-gold" : "bg-primary-soft text-primary"}`}>
          <Icon className="h-4 w-4" />
        </span>
        <span className="text-sm font-bold text-foreground">{label}</span>
      </span>
      {badge && <span className="text-xs font-bold text-primary">{badge}</span>}
    </button>
  );
}

/* ---------------- Admin gate (password) + Panel ---------------- */
function Section({ icon: Icon, title, children }: any) {
  return (
    <div className="rounded-2xl border border-border bg-background/50 p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Icon className="h-3.5 w-3.5" />
        </span>
        <h4 className="text-sm font-black text-foreground">{title}</h4>
      </div>
      {children}
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="w-full min-w-0 rounded-2xl border border-border bg-card p-3 text-center">
      <div className="text-2xl font-black text-primary">{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}

/* ---------------- Motivation modal (post-prayer) ---------------- */
function MotivationModal({ data, onClose, lang }: { data: { dua: DuaItem; msg: DuaItem; prayer: PrayerName } | null; onClose: () => void; lang: "ar" | "en" }) {
  useEffect(() => {
    if (!data) return;
    const id = setTimeout(onClose, 6500);
    return () => clearTimeout(id);
  }, [data, onClose]);
  if (!data) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in" onClick={onClose} />
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-border bg-card p-6 text-center shadow-[var(--shadow-glow)] animate-in fade-in zoom-in-95"
        dir={lang === "ar" ? "rtl" : "ltr"}
      >
        <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary/10" />
        <div className="absolute -left-8 -bottom-8 h-24 w-24 rounded-full surface-gold" />
        <div className="relative">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <Sparkles className="h-7 w-7" />
          </div>
          <div className="text-xs uppercase tracking-widest text-muted-foreground">
            {PRAYER_LABELS[data.prayer][lang]} • +10 XP
          </div>
          <p className="mt-2 text-base font-bold text-foreground">{lang === "ar" ? data.msg.ar : data.msg.en}</p>
          <div className="my-4 h-px w-full bg-border" />
          <p className={`text-sm leading-relaxed text-foreground/80 ${lang === "ar" ? "font-arabic text-base" : ""}`}>
            {lang === "ar" ? data.dua.ar : data.dua.en}
          </p>
          <button
            onClick={onClose}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground shadow-[var(--shadow-soft)] transition-transform hover:scale-105"
          >
            <Star className="h-4 w-4" /> {lang === "ar" ? "آمين" : "Ameen"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Daily content card ---------------- */
function DailyCard({ icon: Icon, title, item, lang, accent }: { icon: any; title: string; item: DuaItem; lang: "ar" | "en"; accent: "primary" | "gold" }) {
  const isGold = accent === "gold";
  return (
    <div className={`rounded-2xl border p-4 ${isGold ? "border-gold/30 bg-gold/5" : "border-border bg-card"} shadow-[var(--shadow-card)]`}>
      <div className="mb-2 flex items-center gap-2">
        <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${isGold ? "bg-gold/20 text-gold" : "bg-primary-soft text-primary"}`}>
          <Icon className="h-3.5 w-3.5" />
        </span>
        <h4 className={`text-[11px] font-black uppercase tracking-wider ${isGold ? "text-gold" : "text-primary"}`}>{title}</h4>
      </div>
      <p className={`text-sm leading-relaxed text-foreground/90 ${lang === "ar" ? "text-base font-medium" : ""}`}>
        {lang === "ar" ? item.ar : item.en}
      </p>
    </div>
  );
}

/* ---------------- Support message ---------------- */
function SupportDialog({ open, onClose, lang }: { open: boolean; onClose: () => void; lang: "ar" | "en" }) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [needLogin, setNeedLogin] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open) return;
    setSent(false);
    setErr("");
    setNeedLogin(false);
    let cancelled = false;
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!cancelled && !data.session) setNeedLogin(true);
      } catch {}
    })();
    return () => { cancelled = true; };
  }, [open]);

  if (!open) return null;

  const send = async (e: any) => {
    e.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    setBusy(true);
    setErr("");
    try {
      const { data: ud } = await supabase.auth.getUser();
      if (!ud?.user) {
        setNeedLogin(true);
        return;
      }
      let username: string | null = name.trim() || null;
      const { data: p } = await supabase.from("profiles").select("username").eq("id", ud.user.id).maybeSingle();
      username = (p as any)?.username || username;
      const { error } = await (supabase.from("suggestions") as any).insert({
        user_id: ud.user.id,
        username,
        title: message.slice(0, 80),
        body: message,
        kind: "support",
      });
      if (error) {
        setErr(t("supportFailed", lang));
        return;
      }
      setSent(true);
      setText("");
      setName("");
    } catch {
      setErr(t("supportFailed", lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in" onClick={onClose} />
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-glow)] animate-in fade-in zoom-in-95"
           dir={lang === "ar" ? "rtl" : "ltr"}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold/20 text-gold">
                <Heart className="h-4 w-4" />
              </span>
              <h3 className="text-lg font-black text-foreground">{t("supportTitle", lang)}</h3>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{t("supportSub", lang)}</p>
          </div>
          <button onClick={onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-accent" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        {sent ? (
          <div className="rounded-2xl border border-primary/30 bg-primary-soft p-4 text-center text-sm font-bold text-primary">
            {t("supportSent", lang)}
          </div>
        ) : needLogin ? (
          <div className="space-y-3">
            <p className="rounded-2xl border border-border bg-background p-4 text-sm leading-6 text-foreground">{t("supportNeedLogin", lang)}</p>
            <button
              onClick={() => { onClose(); navigate({ to: "/auth" }); }}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-sm font-bold text-primary-foreground shadow"
            >
              {t("supportLogin", lang)}
            </button>
          </div>
        ) : (
          <form onSubmit={send} className="space-y-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("nameOptional", lang)}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
            />
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              required
              rows={5}
              placeholder={t("supportPlaceholder", lang)}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
            />
            {err && <p className="text-center text-xs font-bold text-destructive">{err}</p>}
            <button
              type="submit"
              disabled={busy || !text.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-sm font-bold text-primary-foreground shadow disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {busy ? t("sendingNow", lang) : t("supportSend", lang)}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

/* ---------------- Goal picker ---------------- */
function GoalPicker({ open, onClose, onPick, lang, current }: { open: boolean; onClose: () => void; onPick: (g: GoalId) => void; lang: "ar" | "en"; current: GoalId | null }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in" onClick={onClose} />
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-glow)] animate-in fade-in zoom-in-95"
           dir={lang === "ar" ? "rtl" : "ltr"}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Target className="h-4 w-4" />
              </span>
              <h3 className="text-lg font-black text-foreground">{t("chooseGoal", lang)}</h3>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{t("goalSubtitle", lang)}</p>
          </div>
          <button onClick={onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-accent" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-2">
          {GOALS.map((g) => {
            const active = current === g.id;
            return (
              <button key={g.id} onClick={() => onPick(g.id)}
                className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-start transition-all ${
                  active ? "border-primary bg-primary-soft/60" : "border-border bg-background hover:border-primary/40"
                }`}>
                <span className="text-2xl">{g.emoji}</span>
                <span className="flex-1 text-sm font-bold text-foreground">{lang === "ar" ? g.ar : g.en}</span>
                {active && <CheckCircle2 className="h-5 w-5 text-primary" />}
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-center text-[10px] text-muted-foreground">🔒 {t("privacyNote", lang)}</p>
      </div>
    </div>
  );
}

/* ---------------- Mood picker ---------------- */
function MoodPicker({ open, onClose, onPick, lang, current }: { open: boolean; onClose: () => void; onPick: (m: MoodId) => void; lang: "ar" | "en"; current: MoodId | null }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in" onClick={onClose} />
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-glow)] animate-in fade-in zoom-in-95"
           dir={lang === "ar" ? "rtl" : "ltr"}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold/20 text-gold">
                <Smile className="h-4 w-4" />
              </span>
              <h3 className="text-lg font-black text-foreground">{t("howFeel", lang)}</h3>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{t("moodSubtitle", lang)}</p>
          </div>
          <button onClick={onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-accent" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {MOODS.map((m) => {
            const active = current === m.id;
            return (
              <button key={m.id} onClick={() => onPick(m.id)}
                className={`flex flex-col items-center gap-1 rounded-2xl border p-3 transition-all ${
                  active ? "border-gold bg-gold/15" : "border-border bg-background hover:border-gold/40"
                }`}>
                <span className="text-2xl">{m.emoji}</span>
                <span className="text-[11px] font-bold text-foreground">{lang === "ar" ? m.ar : m.en}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* الوضع الرمضاني كامل في شاشة /ramadan — البانر القديم اللي كان هنا اتشال. */

/* ---------------- Dhikr view ---------------- */
function DhikrView({ lang }: { lang: "ar" | "en" }) {
  const [state, setState] = useState(() => ({ count: 0, bestStreak: 0 } as { count: number; bestStreak: number }));
  const [savedToast, setSavedToast] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [customs, setCustoms] = useState<{ ar: string; en?: string; target?: number }[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newAr, setNewAr] = useState("");
  const [newEn, setNewEn] = useState("");
  const [newTarget, setNewTarget] = useState("33");
  const [refreshKey, setRefreshKey] = useState(0);
  // two modes now: a saved "beads" from an earlier build falls back to the medallion
  const [tasbihMode, setTasbihMode] = useState<"counter" | "digital">(() => {
    try { return localStorage.getItem("salah:tasbih-mode") === "digital" ? "digital" : "counter"; }
    catch { return "counter" as const; }
  });
  const setMode = (m: "counter" | "digital") => {
    setTasbihMode(m);
    try { localStorage.setItem("salah:tasbih-mode", m); } catch {}
  };
  useEffect(() => {
    const s = getDhikr();
    setState({ count: s.count, bestStreak: s.bestStreak || 0 });
    setCustoms(getCustomDhikr());
  }, []);
  const sug = useMemo(() => suggestedDhikr(), [refreshKey]);
  const current = sug.list[selectedIdx] ?? sug.list[0];
  const target = current?.target || 33;
  const pct = Math.min(100, (state.count / target) * 100);

  const tap = () => {
    if (typeof navigator !== "undefined" && (navigator as any).vibrate) (navigator as any).vibrate(8);
    const s = incDhikr(); setState({ count: s.count, bestStreak: s.bestStreak || 0 });
    scheduleStatsPush();
  };
  const onReset = () => { const s = resetDhikr(); setState({ count: s.count, bestStreak: s.bestStreak || 0 }); };
  const onSave = () => {
    const s = saveDhikrSession(); setState({ count: s.count, bestStreak: s.bestStreak || 0 });
    setSavedToast(true); setTimeout(() => setSavedToast(false), 1600);
  };

  const sugLabel = sug.kind === "morning" ? t("dhikrMorning", lang) : sug.kind === "evening" ? t("dhikrEvening", lang) : t("dhikrAfter", lang);

  const onAdd = () => {
    const ar = newAr.trim();
    if (!ar) return;
    addCustomDhikr({ ar, en: newEn.trim() || ar, target: Math.max(1, Number(newTarget) || 33) });
    setNewAr(""); setNewEn(""); setNewTarget("33"); setShowAdd(false);
    setCustoms(getCustomDhikr());
    setRefreshKey(k => k + 1);
  };
  const onRemove = (idx: number) => {
    setCustoms(removeCustomDhikr(idx));
    setRefreshKey(k => k + 1);
    setSelectedIdx(0);
  };

  return (
    <div className="space-y-4 pt-2" dir={lang === "ar" ? "rtl" : "ltr"}>
      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={Hand} value={String(state.count)} label={t("dhikrToday", lang)} />
        <StatCard icon={Flame} value={String(state.bestStreak)} label={t("dhikrBest", lang)} accent />
      </div>

      <div className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
        <div className="text-[10px] font-bold uppercase tracking-widest text-primary">{sugLabel}</div>
        <div className="mt-1 text-lg font-black text-foreground">
          {current ? (lang === "ar" ? current.ar : current.en) : ""}
        </div>

        {/* Tasbih style picker */}
        <div className="mt-3 grid grid-cols-2 gap-1 rounded-full bg-muted p-1 text-[11px] font-bold">
          {([
            ["counter", t("tasbihCounter", lang), Hand],
            ["digital", t("tasbihDigital", lang), Sparkles],
          ] as const).map(([id, label, Icon]) => (
            <button key={id} onClick={() => setMode(id)}
              className={`flex items-center justify-center gap-1 rounded-full px-2 py-1.5 transition-all ${
                tasbihMode === id ? "bg-card text-primary shadow" : "text-muted-foreground"
              }`}>
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        {tasbihMode === "counter" && (
          <TasbihRing count={state.count} target={target} pct={pct} onTap={tap} />
        )}
        {tasbihMode === "digital" && (
          <TasbihDigital
            count={state.count}
            onTap={tap}
            onReset={onReset}
            hint={t("tapToCount", lang)}
          />
        )}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button onClick={onReset} className="flex items-center justify-center gap-2 rounded-full border border-border bg-background px-4 py-2.5 text-sm font-bold text-foreground hover:bg-accent">
            <RotateCcw className="h-4 w-4" /> {t("reset", lang)}
          </button>
          <button onClick={onSave} className="flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">
            <Save className="h-4 w-4" /> {savedToast ? t("saved", lang) : t("saveSession", lang)}
          </button>
        </div>
      </div>

      <div className="rounded-3xl border border-border bg-card p-4">
        <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-primary">{t("dhikrSuggested", lang)}</div>
        <div className="space-y-1.5">
          {sug.list.map((d, i) => (
            <button key={i} onClick={() => setSelectedIdx(i)}
              className={`flex w-full items-center justify-between rounded-2xl border p-3 text-start transition-all ${
                selectedIdx === i ? "border-primary surface-soft" : "border-border bg-background hover:border-primary/40"
              }`}>
              <span className="text-sm font-bold text-foreground">{lang === "ar" ? d.ar : d.en}</span>
              <span className="text-[10px] font-bold text-muted-foreground">×{d.target}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-3xl border border-border bg-card p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-primary">{t("customDhikr", lang)}</span>
          <button onClick={() => setShowAdd(s => !s)}
            className="flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-foreground">
            <Plus className="h-3 w-3" /> {t("addDhikr", lang)}
          </button>
        </div>
        {showAdd && (
          <div className="mb-3 space-y-2 rounded-2xl border border-border bg-background p-3">
            <input value={newAr} onChange={e => setNewAr(e.target.value)} placeholder={t("dhikrTextAr", lang)}
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground" dir="rtl" />
            <input value={newEn} onChange={e => setNewEn(e.target.value)} placeholder={t("dhikrTextEn", lang)}
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground" />
            <input value={newTarget} onChange={e => setNewTarget(e.target.value)} type="number" min={1} placeholder={t("dhikrTarget", lang)}
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground" />
            <div className="flex gap-2">
              <button onClick={() => setShowAdd(false)} className="flex-1 rounded-full border border-border bg-background px-3 py-2 text-xs font-bold">{t("cancel", lang)}</button>
              <button onClick={onAdd} className="flex-1 rounded-full bg-primary px-3 py-2 text-xs font-bold text-primary-foreground">{t("add", lang)}</button>
            </div>
          </div>
        )}
        {customs.length === 0 && !showAdd && (
          <p className="text-center text-xs text-muted-foreground">—</p>
        )}
        <div className="space-y-1.5">
          {customs.map((d, i) => (
            <div key={i} className="flex items-center justify-between rounded-2xl border border-border bg-background p-3">
              <span className="text-sm font-bold text-foreground">{lang === "ar" ? d.ar : (d.en || d.ar)}</span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-muted-foreground">×{d.target}</span>
                <button onClick={() => onRemove(i)} className="text-muted-foreground hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="text-center text-[10px] text-muted-foreground">🔒 {t("privacyNote", lang)}</p>
    </div>
  );
}

/* ---------------- Quran view ---------------- */
function QuranView({ lang }: { lang: "ar" | "en" }) {
  const [state, setState] = useState(() => getQuran());
  useEffect(() => { setState(getQuran()); }, []);
  const ayah = useMemo(() => dailyAyah(), []);
  const goalDone = state.todayPages >= state.goal.pagesPerDay;
  const todayPct = Math.min(100, (state.todayPages / state.goal.pagesPerDay) * 100);
  const khatmaPct = khatmaProgressPct(state);

  const setKind = (kind: QuranGoalKind) => {
    const pagesPerDay = kind === "page" ? 1 : kind === "partial" ? 3 : 20;
    setState(setQuranGoal({ kind, pagesPerDay }));
  };

  return (
    <div className="space-y-4 pt-2" dir={lang === "ar" ? "rtl" : "ltr"}>
      <div className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="text-xs text-muted-foreground">{t("quranToday", lang)}</div>
            <div className="text-lg font-black text-foreground">{state.todayPages} / {state.goal.pagesPerDay}</div>
          </div>
          {goalDone && <Sparkles className="h-5 w-5 text-gold" />}
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full" style={{ background: "var(--track)" }}>
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${todayPct}%` }} />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button onClick={() => setState(addQuranPages(-1))}
            className="flex items-center justify-center gap-2 rounded-full border border-border bg-background px-4 py-2.5 text-sm font-bold text-foreground hover:bg-accent">
            <Minus className="h-4 w-4" /> 1
          </button>
          <button onClick={() => setState(addQuranPages(1))}
            className="flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">
            <Plus className="h-4 w-4" /> {t("quranAddPage", lang)}
          </button>
        </div>
      </div>

      <div className="rounded-3xl border border-border bg-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-primary">{t("quranGoal", lang)}</span>
          <span className="text-[10px] text-muted-foreground">{t("quranTotal", lang)}: {state.pagesRead}</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {(["page", "partial", "khatma"] as QuranGoalKind[]).map((k) => {
            const active = state.goal.kind === k;
            const label = k === "page" ? t("goalPage", lang) : k === "partial" ? t("goalPartial", lang) : t("goalKhatma", lang);
            return (
              <button key={k} onClick={() => setKind(k)}
                className={`rounded-2xl border p-3 text-xs font-bold transition-all ${
                  active ? "border-primary bg-primary-soft/60 text-primary" : "border-border bg-background text-foreground hover:border-primary/40"
                }`}>
                {label}
              </button>
            );
          })}
        </div>
        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>{t("quranKhatma", lang)}</span>
            <span className="font-bold text-foreground">{khatmaPct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-gradient-to-r from-primary to-gold transition-all" style={{ width: `${khatmaPct}%` }} />
          </div>
        </div>
      </div>

      <DailyCard icon={Quote} title={t("quranAyah", lang)} item={ayah} lang={lang} accent="primary" />
      <p className="text-center text-[10px] text-muted-foreground">🔒 {t("privacyNote", lang)}</p>
    </div>
  );
}

/* ---------------- Background push row ---------------- */
/* ---------------- حالة الإشعارات + تجربة ---------------- */
function NotificationStatusRow({ lang, onGranted }: { lang: "ar" | "en"; onGranted: () => void }) {
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">(() => notificationPermission());
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { setPerm(notificationPermission()); }, []);

  const test = async () => {
    if (busy) return;
    setBusy(true); setMsg(null);
    let p = notificationPermission();
    if (p === "default") {
      p = await requestNotificationPermission();
      setPerm(p);
      if (p === "granted") onGranted();
    }
    if (p === "granted") {
      const ok = await notifyNow({
        title: lang === "ar" ? "إشعار تجريبي 🤍" : "Test notification",
        body: lang === "ar" ? "الإشعارات شغالة على جهازك." : "Notifications work on your phone.",
        tag: "salati-test",
      });
      setMsg(ok
        ? (lang === "ar" ? "تم إرسال الإشعار التجريبي." : "Test notification sent.")
        : (lang === "ar" ? "المتصفح رفض عرض الإشعار." : "The browser refused to show it."));
    } else if (p === "denied") {
      setMsg(lang === "ar" ? "الإشعارات مرفوضة من إعدادات الموبايل." : "Notifications are blocked in your phone settings.");
    } else if (p === "unsupported") {
      setMsg(lang === "ar" ? "المتصفح ده مش بيدعم الإشعارات." : "This browser does not support notifications.");
    }
    setBusy(false);
  };

  const stateText =
    perm === "granted"
      ? (lang === "ar" ? "مسموحة على الجهاز" : "Allowed on this device")
      : perm === "denied"
        ? (lang === "ar" ? "مرفوضة" : "Blocked")
        : perm === "unsupported"
          ? (lang === "ar" ? "غير مدعومة" : "Not supported")
          : (lang === "ar" ? "لسه مش مفعّلة" : "Not enabled yet");

  return (
    <div className="rounded-2xl border border-border bg-card/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[12px] font-bold text-foreground">
            <Bell className="h-3.5 w-3.5 text-primary" />
            {lang === "ar" ? "حالة الإشعارات" : "Notification status"}
          </div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">{stateText}</p>
        </div>
        <button onClick={test} disabled={busy}
          className="shrink-0 rounded-full border border-primary/40 px-3 py-1.5 text-[11px] font-bold text-primary disabled:opacity-60">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : (lang === "ar" ? "جرّب الإشعار" : "Test")}
        </button>
      </div>

      {perm === "denied" && (
        <p className="mt-2 rounded-xl bg-destructive/10 p-2 text-[11px] leading-relaxed text-destructive">
          {lang === "ar"
            ? "الإشعارات مقفولة من إعدادات الموبايل. افتح إعدادات الجهاز ← صلاتك (أو المتصفح) ← الإشعارات، وشغّلها من هناك. المتصفح مش هيسألك تاني لوحده."
            : "Notifications are blocked in your phone settings. Open Settings → Salati (or your browser) → Notifications and turn them on there. The browser will not ask again by itself."}
        </p>
      )}

      {msg && <p className="mt-2 text-[11px] font-bold text-primary">{msg}</p>}
    </div>
  );
}

function BackgroundPushRow({ settings, loc }: { settings: Settings; loc: { lat: number; lon: number } | null }) {
  const lang = settings.lang;
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<PrayerPrefs>(() => loadPrayerPrefs());

  useEffect(() => {
    let cancel = false;
    (async () => {
      const sub = await getExistingPushSubscription();
      if (!cancel) setEnabled(!!sub);
    })();
    return () => { cancel = true; };
  }, []);

  const labels = lang === "ar"
    ? {
        title: "أذان وإشعارات في الخلفية",
        sub: "يصلك تنبيه الأذان حتى لو التطبيق مقفول",
        on: "مفعّل",
        enable: "تفعيل",
        disable: "إيقاف",
        needLoc: "فعّل تحديد الموقع أولاً",
        denied: "تم رفض إذن الإشعارات",
        ok: "تم التفعيل بنجاح ✅",
        err: "تعذر التفعيل",
        test: "اختبر الإشعار الآن",
        testTitle: "إشعار تجريبي 🤍",
        testBody: "الإشعارات تعمل بنجاح",
        testSent: "تم إرسال الإشعار التجريبي",
        testNeed: "فعّل الإشعارات أولاً",
        prayersTitle: "تنبيه كل صلاة",
        atAdhan: "مع الأذان",
      }
    : {
        title: "Background Athan & alerts",
        sub: "Get prayer alerts even when the app is closed",
        on: "Enabled",
        enable: "Enable",
        disable: "Disable",
        needLoc: "Enable location first",
        denied: "Notification permission denied",
        ok: "Enabled successfully ✅",
        err: "Failed to enable",
        test: "Send a test notification",
        testTitle: "Test notification 🤍",
        testBody: "Notifications are working",
        testSent: "Test notification sent",
        testNeed: "Enable notifications first",
        prayersTitle: "Alert for each prayer",
        atAdhan: "At adhan",
      };

  const onEnable = async () => {
    if (!loc) { setMsg(labels.needLoc); return; }
    setBusy(true); setMsg(null);
    try {
      const r = await subscribeToPush({
        latitude: loc.lat,
        longitude: loc.lon,
        calcMethod: settings.method,
        reminderMinutes: settings.reminderMinutes,
        athanEnabled: settings.athanSound,
        language: settings.lang,
        prayers: prefs,
      });
      if (r.ok) { setEnabled(true); setMsg(labels.ok); }
      else { setMsg(r.error?.includes("denied") ? labels.denied : labels.err); }
    } finally { setBusy(false); }
  };

  const onDisable = async () => {
    setBusy(true);
    try { await unsubscribeFromPush(); setEnabled(false); setMsg(null); }
    finally { setBusy(false); }
  };

  const onTest = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") { setMsg(labels.testNeed); return; }
    setBusy(true); setMsg(null);
    try {
      // Real push through the worker, so this proves the closed-app path and
      // not just that the phone can draw a notification locally.
      if (enabled) {
        const r = await sendTestPush();
        if (r.ok) { setMsg(labels.testSent); return; }
        setMsg(labels.err);
        return;
      }
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg) {
        await reg.showNotification(lang === "ar" ? "صلاتك" : "Salati", {
          body: labels.testBody,
          icon: assetUrl("icon-192.png"),
          // Monochrome silhouette: Android masks the badge, so the full-colour
          // icon showed up as a plain white square.
          badge: assetUrl("badge-96.png"),
          tag: "salati-test",
          dir: lang === "ar" ? "rtl" : "ltr",
          lang,
        });
      } else {
        new Notification(lang === "ar" ? "صلاتك" : "Salati", {
          body: labels.testBody,
          icon: assetUrl("icon-192.png"),
        });
      }
      setMsg(labels.testSent);
    } catch {
      setMsg(labels.err);
    } finally { setBusy(false); }
  };

  const changePrayer = (prayer: (typeof PRAYER_KEYS)[number], patch: { enabled?: boolean; offset?: number }) => {
    const next: PrayerPrefs = { ...prefs, [prayer]: { ...prefs[prayer], ...patch } };
    setPrefs(next);
    savePrayerPrefs(next);
    if (enabled) void updatePushSettings(next, lang);
  };

  if (!pushSupported()) return null;

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <span className="text-sm font-bold">{labels.title}</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{labels.sub}</p>
        </div>
        {enabled ? (
          <button onClick={onDisable} disabled={busy}
            className="rounded-full bg-secondary px-3 py-1.5 text-xs font-bold text-foreground/70 disabled:opacity-50">
            {busy ? "..." : labels.disable}
          </button>
        ) : (
          <button onClick={onEnable} disabled={busy}
            className="rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground disabled:opacity-50">
            {busy ? "..." : labels.enable}
          </button>
        )}
      </div>
      <button
        onClick={onTest}
        disabled={busy}
        className="mt-3 w-full rounded-full border border-border bg-background px-3 py-2 text-xs font-bold text-foreground/80 hover:bg-secondary disabled:opacity-50"
      >
        {labels.test}
      </button>
      {enabled && (
        <div className="mt-3 space-y-2">
          <p className="px-1 text-[11px] font-bold text-muted-foreground">{labels.prayersTitle}</p>
          {PRAYER_KEYS.map((p) => (
            <div key={p} className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2">
              <span className="text-xs font-bold text-foreground">{PRAYER_LABELS[p][lang]}</span>
              <div className="flex items-center gap-2">
                <select
                  value={prefs[p].offset}
                  onChange={(e) => changePrayer(p, { offset: Number(e.target.value) })}
                  className="rounded-full border border-border bg-background px-2 py-1 text-[11px] font-bold"
                >
                  {[-15, -10, -5, 0, 5, 10].map((n) => (
                    <option key={n} value={n}>
                      {n === 0 ? labels.atAdhan : `${n > 0 ? "+" : ""}${n} ${lang === "ar" ? "د" : "min"}`}
                    </option>
                  ))}
                </select>
                <Toggle on={prefs[p].enabled} onChange={(v: boolean) => changePrayer(p, { enabled: v })} />
              </div>
            </div>
          ))}
        </div>
      )}
      {msg && <p className="mt-2 text-[11px] font-medium text-primary">{msg}</p>}
    </div>
  );
}

/* ---------------- Qibla Compass ---------------- */
// Bearing from user (lat1,lon1) to Kaaba (lat2,lon2) in degrees clockwise from true North.
// Initial great-circle bearing: θ = atan2(sinΔλ·cosφ2, cosφ1·sinφ2 − sinφ1·cosφ2·cosΔλ)
// متأكد: القاهرة (30.0444, 31.2357) → 136.1° (شمال حقيقي).
function qiblaBearing(lat1: number, lon1: number): number {
  const lat2 = 21.422487, lon2 = 39.826206;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
            Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/* الانحراف المغناطيسي التقريبي (شرق = موجب) لأشهر المناطق — تقريب WMM، خطأه ±٢°.
   الشمال اللي بيطلع من حساسات أندرويد شمال مغناطيسي، فلازم نضيف الانحراف عشان نوصل للحقيقي.
   على iOS مفيش داعي: webkitCompassHeading شمال حقيقي أصلًا. */
const DECL_POINTS: Array<[number, number, number]> = [
  [30.04, 31.24, 4.5],   // القاهرة
  [31.20, 29.92, 4.6],   // الإسكندرية
  [24.71, 46.68, 3.0],   // الرياض
  [21.49, 39.19, 2.8],   // جدة
  [25.20, 55.27, 2.3],   // دبي
  [25.29, 51.53, 2.5],   // الدوحة
  [29.37, 47.98, 3.4],   // الكويت
  [33.31, 44.36, 5.0],   // بغداد
  [31.95, 35.93, 4.4],   // عمّان
  [33.89, 35.50, 4.5],   // بيروت
  [41.01, 28.98, 5.5],   // إسطنبول
  [35.69, 51.39, 5.5],   // طهران
  [15.50, 32.56, 3.4],   // الخرطوم
  [33.57, -7.59, -2.6],  // الدار البيضاء
  [36.75, 3.06, 0.5],    // الجزائر
  [36.80, 10.18, 1.5],   // تونس
  [32.89, 13.19, 2.5],   // طرابلس
  [51.51, -0.13, 0.7],   // لندن
  [48.86, 2.35, 1.6],    // باريس
  [52.52, 13.40, 3.0],   // برلين
  [40.42, -3.70, -1.6],  // مدريد
  [41.90, 12.50, 3.0],   // روما
  [55.76, 37.62, 11.5],  // موسكو
  [40.71, -74.01, -12.5],// نيويورك
  [43.65, -79.38, -11.0],// تورونتو
  [41.88, -87.63, -5.0], // شيكاغو
  [34.05, -118.24, 11.5],// لوس أنجلوس
  [29.76, -95.37, 4.0],  // هيوستن
  [-6.21, 106.85, 0.8],  // جاكرتا
  [3.14, 101.69, 0.3],   // كوالالمبور
  [24.86, 67.01, 2.5],   // كراتشي
  [28.61, 77.21, 1.0],   // دلهي
  [23.81, 90.41, 1.0],   // دكا
  [6.52, 3.38, -1.5],    // لاجوس
  [-1.29, 36.82, 0.5],   // نيروبي
  [-33.87, 151.21, 12.5],// سيدني
  [-37.81, 144.96, 11.5],// ملبورن
  [-23.55, -46.63, -20.0],// ساو باولو
];

function magneticDeclination(lat: number, lon: number): number {
  let best: number | null = null;
  let bestD = Infinity;
  for (const [la, lo, dec] of DECL_POINTS) {
    const dy = (lat - la) * 111;
    const dx = (lon - lo) * 111 * Math.cos((lat * Math.PI) / 180);
    const d = Math.hypot(dx, dy);
    if (d < bestD) { bestD = d; best = dec; }
  }
  return bestD <= 800 && best != null ? best : 0;
}

/* دوران الشاشة: البوصلة بتتقري من حرف الشاشة الحالي مش من حرف الجهاز */
function screenAngle(): number {
  if (typeof window === "undefined") return 0;
  const so: any = (window as any).screen?.orientation;
  if (so && typeof so.angle === "number") return so.angle;
  const o = (window as any).orientation;
  return typeof o === "number" ? o : 0;
}

function QiblaCompass({ lat, lon, lang, approx = false }: { lat: number; lon: number; lang: "ar" | "en"; approx?: boolean }) {
  const bearing = useMemo(() => qiblaBearing(lat, lon), [lat, lon]);
  const [heading, setHeading] = useState<number | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [needsPerm, setNeedsPerm] = useState(false);
  // Raw sensor target, the eased value we actually draw, and the frame handle.
  const targetRef = useRef<number | null>(null);
  const easedRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  // Hysteresis, so the «facing the Qibla» chip does not flicker on and off.
  const [aligned, setAligned] = useState(false);
  const [relative, setRelative] = useState(false);   // بوصلة نسبية (مش شمال مطلق)
  const [noSensor, setNoSensor] = useState(false);   // الجهاز مش بيبعت قراءة
  const [calib, setCalib] = useState(false);         // رسالة معايرة ظاهرة

  useEffect(() => {
    if (typeof window === "undefined") return;
    const AnyDO: any = (window as any).DeviceOrientationEvent;
    if (AnyDO && typeof AnyDO.requestPermission === "function") setNeedsPerm(true);
  }, []);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    // One eased step per frame instead of a state write per sensor event,
    // so the needle glides instead of twitching.
    const tick = () => {
      rafRef.current = null;
      const t = targetRef.current;
      if (t == null) return;
      const c = easedRef.current;
      let next: number;
      if (c == null) next = t;
      else {
        const d = ((t - c + 540) % 360) - 180;
        next = Math.abs(d) < 0.35 ? t : (c + d * 0.2 + 360) % 360;
      }
      easedRef.current = next;
      setHeading(next);
      const gap = ((t - next + 540) % 360) - 180;
      if (Math.abs(gap) > 0.35) rafRef.current = requestAnimationFrame(tick);
    };

    const decl = magneticDeclination(lat, lon);
    let sawAbsolute = false;

    const push = (h: number) => {
      targetRef.current = ((h % 360) + 360) % 360;
      if (rafRef.current == null) rafRef.current = requestAnimationFrame(tick);
    };

    const handler = (e: DeviceOrientationEvent & { webkitCompassHeading?: number; absolute?: boolean }) => {
      const isAbs = e.absolute === true || (e.type || "").indexOf("absolute") >= 0;

      // iOS: شمال حقيقي جاهز — مفيش انحراف نضيفه. القيمة -١ معناها مفيش بوصلة على الجهاز.
      if (typeof e.webkitCompassHeading === "number" && !Number.isNaN(e.webkitCompassHeading)) {
        if (e.webkitCompassHeading < 0) return;
        sawAbsolute = true;
        setRelative(false);
        push(e.webkitCompassHeading + screenAngle());
        return;
      }
      if (e.alpha == null) return;
      if (isAbs) sawAbsolute = true;
      // كروم على أندرويد (من إصدار ٥٠) بيبعت deviceorientation بقيم *نسبية* جنب
      // deviceorientationabsolute. النسبية مش شمال حقيقي وبتقلب السهم، فبعد ما
      // تيجي قراءة مطلقة بنتجاهلها.
      else if (sawAbsolute) return;
      // alpha بيتقاس عكس عقارب الساعة من الشمال، فالـheading = 360 - alpha
      let h = 360 - e.alpha;
      if (isAbs) {
        // الشمال بتاع الحساسات المغناطيسية → نحوّله لحقيقي
        h += decl;
        setRelative(false);
      } else {
        setRelative(true);
      }
      push(h + screenAngle());
    };

    window.addEventListener("deviceorientationabsolute" as any, handler as any, true);
    window.addEventListener("deviceorientation" as any, handler as any, true);
    const alive = window.setTimeout(() => setNoSensor(targetRef.current == null), 2200);
    return () => {
      window.clearTimeout(alive);
      window.removeEventListener("deviceorientationabsolute" as any, handler as any, true);
      window.removeEventListener("deviceorientation" as any, handler as any, true);
      if (rafRef.current != null) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    };
  }, [enabled, lat, lon]);

  const enable = async () => {
    try {
      const AnyDO: any = (window as any).DeviceOrientationEvent;
      if (AnyDO && typeof AnyDO.requestPermission === "function") {
        const res = await AnyDO.requestPermission();
        if (res !== "granted") return;
      }
      targetRef.current = null;
      easedRef.current = null;
      setHeading(null);
      setEnabled(true);
    } catch { setEnabled(true); }
  };

  // Real stop: drop the listeners, cancel the frame, cancel any vibration,
  // and put the needle back to its resting position.
  const calibrate = () => {
    easedRef.current = null;
    targetRef.current = null;
    setHeading(null);
    setCalib(true);
    if (typeof navigator !== "undefined" && (navigator as any).vibrate) (navigator as any).vibrate(10);
    window.setTimeout(() => setCalib(false), 7000);
  };

  const stop = () => {
    setEnabled(false);
    setHeading(null);
    setAligned(false);
    setRelative(false);
    setNoSensor(false);
    setCalib(false);
    targetRef.current = null;
    easedRef.current = null;
    if (rafRef.current != null) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    if (typeof navigator !== "undefined" && (navigator as any).vibrate) (navigator as any).vibrate(0);
  };

  const needleRotation = heading != null ? bearing - heading : bearing;

  useEffect(() => {
    if (heading == null) { setAligned(false); return; }
    const off = Math.abs(((bearing - heading + 540) % 360) - 180);
    setAligned((was) => (was ? off < 14 : off < 8));
  }, [heading, bearing]);

  const L = {
    title: lang === "ar" ? "بوصلة القبلة" : "Qibla Compass",
    hint: lang === "ar" ? "وجّه هاتفك ليتّجه السهم للأعلى" : "Point your phone so the arrow faces up",
    enable: lang === "ar" ? "تفعيل البوصلة" : "Enable compass",
    stop: lang === "ar" ? "إيقاف البوصلة" : "Stop compass",
    bearing: lang === "ar" ? "اتجاه القبلة" : "Qibla bearing",
    aligned: lang === "ar" ? "أنت في اتجاه القبلة" : "You're facing the Qibla",
    calibrate: lang === "ar" ? "ظبّط البوصلة" : "Calibrate compass",
    calibHint: lang === "ar" ? "لفّ الموبايل على شكل ٨ مرتين وهو في إيدك" : "Move your phone in a figure-8 twice",
    relative: lang === "ar" ? "بوصلة تقريبية — مفيش شمال مطلق على الجهاز ده" : "Approximate compass — no absolute north on this device",
    noSensor: lang === "ar" ? "الجهاز مش بيبعت قراءة بوصلة — استخدم السهم فوق" : "No compass sensor reading — use the arrow above",
    approx: lang === "ar" ? "الزاوية محسوبة من القاهرة (الموقع مش مفعّل)" : "Angle computed from Cairo (location off)",
  };

  return (
    <div className="relative overflow-hidden rounded-[30px] border border-border bg-card p-5 shadow-[var(--shadow-card)]">
      <MosqueSkyline className="pointer-events-none absolute -bottom-2 left-0 h-[76px] w-full" opacity={0.4} />
      <div className="relative mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <KaabaIcon className="h-8 w-8" />
          <div>
            <div className="text-sm font-black text-foreground">{L.title}</div>
            <div className="text-[10px] font-medium text-muted-foreground">Qibla Compass</div>
            {approx && <div className="text-[9px] font-bold text-amber-600">{L.approx}</div>}
          </div>
        </div>
        {aligned && (
          <span className="rounded-full bg-primary px-2 py-1 text-[10px] font-bold text-primary-foreground">
            {L.aligned}
          </span>
        )}
      </div>

      <div className="relative mx-auto my-2 flex h-44 w-44 items-center justify-center">
        {/* outer glow */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-gold/30 via-transparent to-primary/30 blur-2xl" />
        {/* dial */}
        <div className="relative flex h-40 w-40 items-center justify-center rounded-full border-2 border-gold/50 bg-background/70 shadow-inner">
          {/* القرص بيلف عكس الـheading عشان N يفضل على الشمال الحقيقي */}
          <div
            className={`absolute inset-0 flex items-center justify-center ${enabled ? "" : "transition-transform duration-700 ease-out"}`}
            style={{ transform: `rotate(${heading != null ? -heading : 0}deg)` }}
          >
          <svg aria-hidden="true" viewBox="0 0 160 160" fill="none" className="pointer-events-none absolute inset-0 h-full w-full">
            <circle cx="80" cy="80" r="77" stroke="var(--leaf-gold)" strokeWidth="2.5" opacity=".5" />
            <circle cx="80" cy="80" r="69" stroke="var(--leaf-gold)" strokeWidth="1" opacity=".35" strokeDasharray="2 7" />
            {Array.from({ length: 60 }, (_, i) => (
              <line key={i} x1="80" y1="5" x2="80" y2={i % 5 === 0 ? "14" : "10"}
                stroke="var(--leaf-gold)" strokeWidth={i % 5 === 0 ? 1.8 : 1}
                opacity={i % 5 === 0 ? ".55" : ".3"} transform={`rotate(${i * 6} 80 80)`} />
            ))}
          </svg>
          {/* cardinals */}
          <span className="absolute top-2 text-[10px] font-bold text-muted-foreground">N</span>
          <span className="absolute bottom-2 text-[10px] font-bold text-muted-foreground">S</span>
          <span className="absolute left-2 text-[10px] font-bold text-muted-foreground">W</span>
          <span className="absolute right-2 text-[10px] font-bold text-muted-foreground">E</span>
          {/* tick ring */}
          <div className="absolute inset-2 rounded-full border border-dashed border-gold/30" />
          </div>
          {/* Qibla arrow */}
          <div
            className={`absolute h-full w-full ${enabled ? "" : "transition-transform duration-700 ease-out"}`}
            style={{ transform: `rotate(${needleRotation}deg)` }}
          >
            <svg viewBox="0 0 160 160" className="h-full w-full" aria-hidden="true">
              <path d="M80 80 L80 38" stroke="var(--leaf-2)" strokeWidth="7" strokeLinecap="round" />
              <path d="M62 48 L80 20 L98 48 Z" fill="var(--leaf-2)" strokeLinejoin="round" />
            </svg>
          </div>
          {/* Kaaba at the centre */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <KaabaIcon className="h-6 w-6" />
          </div>
        </div>
      </div>

      {enabled ? (
        <div className="relative">
          <p className="text-center text-[11px] text-muted-foreground">{L.bearing}: {Math.round(bearing)}° · {L.hint}</p>
          {(relative || noSensor) && (
            <p className="mt-1 text-center text-[10px] font-medium text-amber-600">{noSensor ? L.noSensor : L.relative}</p>
          )}
          {calib && (
            <p className="mt-1 rounded-xl bg-primary/10 px-3 py-1.5 text-center text-[10px] font-bold text-primary">{L.calibHint}</p>
          )}
          <div className="relative z-10 mt-2 flex items-center justify-center gap-2">
            <button
              onClick={calibrate}
              className="flex items-center justify-center gap-2 rounded-full border border-gold/50 bg-background/60 px-4 py-2 text-xs font-bold text-foreground"
            >
              <Compass className="h-3.5 w-3.5" />
              {L.calibrate}
            </button>
            <button
              onClick={stop}
              className="flex items-center justify-center gap-2 rounded-full border border-gold/50 bg-background/60 px-4 py-2 text-xs font-bold text-foreground"
            >
              <Power className="h-3.5 w-3.5" />
              {L.stop}
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={enable}
          className="relative z-10 mx-auto flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-[var(--shadow-glow)]"
        >
          <MapPin className="h-3.5 w-3.5" />
          {needsPerm ? L.enable : L.enable}
        </button>
      )}
    </div>
  );
}

/* ---------------- Kaaba icon (SVG, replaces the emoji) ---------------- */
function KaabaIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="5" y="4.5" width="14" height="15" rx="2" fill="#0E3B2E" />
      <rect x="5" y="8" width="14" height="2.2" fill="#C9A44D" />
      <rect x="10.5" y="12.2" width="3" height="5.4" rx=".8" fill="#C9A44D" opacity=".85" />
      <rect x="5" y="4.5" width="14" height="15" rx="2" stroke="#C9A44D" strokeWidth="1.1" />
    </svg>
  );
}

