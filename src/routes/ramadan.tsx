import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight, BookOpen, CalendarDays, CheckCircle2, Circle, Copy, Loader2, MapPin,
  Moon, Share2, Sparkles, Star, Trophy, X,
} from "lucide-react";
import { type PrayerName, type Times, fetchTimes, fmtCountdown, getLocation, todayKey } from "@/lib/prayer";
import { EGYPT_CITIES } from "@/lib/cities";
import { getCachedTimes, getLog, getSavedLocation, getSettings, saveLocation, setCachedTimes, setSettings, togglePrayer } from "@/lib/storage";
import { getQuran, getRamadanLog, toggleJuz, toggleRamadanField, type RamadanDay } from "@/lib/companion";
import { scheduleLogPush } from "@/lib/log-sync";
import { scheduleStatsPush } from "@/lib/social-stats";
import {
  RAMADAN_CHALLENGES, RAMADAN_EXTRAS, challengeScore, dailyDua, dailyPlan, dailyVerse, fetchImsakiya,
  fullDays, imsakiyaFor, ramadanSeason, totalTicks, verseRef, type ImsakiyaDay,
} from "@/lib/ramadan";
import { hijriInfo } from "@/lib/hijri";
import { NextPrayerCard, RamadanPrayerStrip } from "@/components/NextPrayerCard";
import { Crescent, IslamicOrnament, Lantern } from "@/components/ramadan-art";

export const Route = createFileRoute("/ramadan")({
  component: RamadanPage,
  head: () => ({ meta: [{ title: "صلاتك — رمضان كريم" }] }),
});

function RamadanPage() {
  const navigate = useNavigate();
  const [settings, setSettingsState] = useState(() => getSettings());
  const lang = settings.lang;
  const ar = lang === "ar";

  const [loc, setLoc] = useState<ReturnType<typeof getSavedLocation>>(null);
  const [times, setTimes] = useState<Times | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [loadingTimes, setLoadingTimes] = useState(false);
  const [locBusy, setLocBusy] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const [log, setLogState] = useState(() => getLog());

  const [days, setDays] = useState<ImsakiyaDay[]>([]);
  const [calLoading, setCalLoading] = useState(false);
  const [calError, setCalError] = useState<string | null>(null);

  const [quran, setQuran] = useState(() => getQuran());
  const [ramadanLog, setRamadanLog] = useState<Record<string, RamadanDay>>(() => getRamadanLog());
  const [toast, setToast] = useState<string | null>(null);

  const today = todayKey(now);
  const season = useMemo(() => ramadanSeason(now), [today]);

  useEffect(() => {
    setLoc(getSavedLocation());
    setQuran(getQuran());
    setRamadanLog(getRamadanLog());
    setLogState(getLog());
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  /* الشاشة دي بتلبس هوية رمضان على مستوى الصفحة كلها،
     وأول ما نسيبها بترجع للاختيار المحفوظ في الإعدادات. */
  useEffect(() => {
    /* الشاشة دي بتفتح لوحدها من لينك مباشر كمان، فبتلبس الوضع الليلي
       والوضع الرمضاني من الإعدادات المحفوظة قبل أي حاجة. */
    const stored = getSettings();
    document.documentElement.classList.toggle("dark", !!stored.dark);
    document.documentElement.classList.add("ramadan");
    /* فتح الشاشة دي = اختار الوضع الرمضاني، وبنحفظ اختياره */
    if (!stored.ramadan) setSettings({ ...stored, ramadan: true });
    return () => {
      document.documentElement.classList.toggle("ramadan", !!getSettings().ramadan);
    };
  }, []);

  const persist = useCallback((next: typeof settings) => {
    setSettingsState(next);
    setSettings(next);
  }, []);

  /* مواقيت النهاردة: نفس المصدر ونفس الكاش بتاع الرئيسية */
  useEffect(() => {
    if (!loc) return;
    const cacheKey = `${today}:${settings.method}`;
    const cached = getCachedTimes(cacheKey);
    if (cached) { setTimes(cached); return; }
    setLoadingTimes(true);
    fetchTimes(loc.lat, loc.lon, new Date(), settings.method)
      .then((t) => { setTimes(t); setCachedTimes(cacheKey, t); })
      .finally(() => setLoadingTimes(false));
  }, [loc, settings.method, today]);

  /* الإمساكية: كل أيام رمضان بمواقيت حقيقية */
  useEffect(() => {
    if (!loc) return;
    let cancelled = false;
    setCalLoading(true); setCalError(null);
    fetchImsakiya(loc.lat, loc.lon, settings.method, season.year)
      .then((d) => { if (!cancelled) setDays(d); })
      .catch((e: any) => { if (!cancelled) setCalError(e?.message || "تعذّر تحميل الإمساكية"); })
      .finally(() => { if (!cancelled) setCalLoading(false); });
    return () => { cancelled = true; };
  }, [loc, settings.method, season.year]);

  /* تحدّي القرآن بيتحسب من قراءته الحقيقية */
  useEffect(() => {
    if (!quran.goal?.pagesPerDay) return;
    if (quran.todayPages < quran.goal.pagesPerDay) return;
    if (ramadanLog[today]?.quran) return;
    setRamadanLog(toggleRamadanField(today, "quran"));
  }, [quran.todayPages, quran.goal?.pagesPerDay, ramadanLog, today]);

  /* لو جاي من كارت في الرئيسية، انزل على القسم المطلوب */
  useEffect(() => {
    const h = typeof window !== "undefined" ? window.location.hash.replace("#", "") : "";
    if (!h) return;
    const el = document.getElementById(h);
    if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
  }, [days.length]);

  const detectLocation = async () => {
    setLocError(null); setLocBusy(true);
    try {
      const l = await getLocation();
      saveLocation(l); setLoc(l);
    } catch {
      setLocError(ar ? "تعذّر الوصول للموقع. اسمح بالوصول أو اختار محافظتك." : "Could not get your location.");
    } finally { setLocBusy(false); }
  };

  const pickCity = (id: string) => {
    const city = EGYPT_CITIES.find((c) => c.id === id);
    if (!city) return;
    const l = { lat: city.lat, lon: city.lon, label: ar ? city.ar : city.en };
    saveLocation(l); setLoc(l); setLocError(null);
  };

  const flash = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 1900); };

  const turnOff = () => {
    persist({ ...settings, ramadan: false });
    navigate({ to: "/" });
  };

  const todayRow = imsakiyaFor(days, today);
  const shownRow = todayRow || days[0] || null;
  const hijri = useMemo(() => hijriInfo(now), [now]);

  /* عدّاد الإفطار: بس لو إحنا في رمضان والوقت بين الفجر والمغرب */
  const iftarMs = (() => {
    if (!todayRow || !season.isNow) return null;
    const [mh, mm] = todayRow.maghrib.split(":").map(Number);
    const target = new Date(now); target.setHours(mh, mm, 0, 0);
    const [fh, fm] = todayRow.fajr.split(":").map(Number);
    const fajr = new Date(now); fajr.setHours(fh, fm, 0, 0);
    if (now < fajr || now > target) return null;
    return target.getTime() - now.getTime();
  })();

  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-background pb-28">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
        <IslamicOrnament className="absolute -right-24 -top-24 h-72 w-72" opacity={0.1} />
        <IslamicOrnament className="absolute -left-28 bottom-0 h-80 w-80" opacity={0.08} />
      </div>

      <header className="sticky top-0 z-20 border-b" style={{ background: "color-mix(in srgb, var(--background) 92%, transparent)", borderColor: "color-mix(in srgb, var(--ram-gold) 30%, transparent)", backdropFilter: "blur(10px)" }}>
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <button onClick={() => navigate({ to: "/" })} className="flex h-9 w-9 items-center justify-center rounded-full" aria-label={ar ? "رجوع للرئيسية" : "Back home"} style={{ color: "var(--ram-ink)" }}>
            <ArrowRight className={`h-5 w-5 ${ar ? "" : "rotate-180"}`} />
          </button>
          <div className="flex items-center gap-2">
            <Crescent className="h-5 w-5" fill="var(--ram-gold)" />
            <span className="text-[15px] font-black" style={{ color: "var(--ram-ink)" }}>{ar ? "رمضان كريم" : "Ramadan"}</span>
          </div>
          <button onClick={turnOff} className="rounded-full px-3 py-1.5 text-[11px] font-bold" style={{ border: "1px solid color-mix(in srgb, var(--ram-gold) 55%, transparent)", color: "var(--ram-gold-ink)" }}>
            {ar ? "إيقاف" : "Off"}
          </button>
        </div>
      </header>

      <main className="ramadan-fade mx-auto max-w-2xl space-y-4 px-4 pt-4">
        <section className="relative overflow-hidden rounded-3xl p-6 text-center" style={{ background: "linear-gradient(150deg, #4A2F6B 0%, #392456 50%, #24143F 100%)", border: "1px solid color-mix(in srgb, var(--ram-gold) 55%, transparent)" }}>
          <IslamicOrnament className="pointer-events-none absolute -left-10 -top-10 h-48 w-48" opacity={0.16} />
          <Lantern className="pointer-events-none absolute right-3 top-2 h-20 w-10 opacity-95" />
          <Crescent className="pointer-events-none absolute left-4 top-4 h-12 w-12 opacity-95" fill="var(--ram-gold-light)" />
          <div className="relative">
            <div className="mx-auto inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-[12px] font-black" style={{ background: "rgba(251,245,234,.14)", color: "var(--ram-gold-light)", border: "1px solid rgba(228,201,141,.4)" }}>
              <Sparkles className="h-3.5 w-3.5" /> {ar ? "رمضان كريم" : "Ramadan Kareem"}
            </div>
            <h1 className="mt-3 text-[22px] font-black leading-snug" style={{ color: "#FBF5EA" }}>
              {season.isNow
                ? (ar ? `اليوم ${season.dayNumber} من رمضان` : `Day ${season.dayNumber} of Ramadan`)
                : (ar ? `باقي ${season.daysUntil} يوم على رمضان` : `${season.daysUntil} days to Ramadan`)}
            </h1>
            <p className="mt-1.5 text-[12px]" style={{ color: "rgba(251,245,234,.8)" }}>
              {ar
                ? `${hijri.weekdayAr} ${hijri.day} ${hijri.monthAr} ${hijri.year} هـ`
                : `${hijri.weekdayEn}, ${hijri.day} ${hijri.monthEn} ${hijri.year} AH`}
            </p>
            <p className="mx-auto mt-3 max-w-[34ch] text-[12.5px] leading-relaxed" style={{ color: "rgba(251,245,234,.92)" }}>
              {ar ? "كل عام وأنت بخير — قرآن وقيام وذكر، وسلسلتك تكبر معاك." : "May your worship this month be accepted."}
            </p>
          </div>
        </section>

        {!loc && (
          <section className="rounded-3xl border p-5 text-center" style={{ background: "var(--card)", borderColor: "color-mix(in srgb, var(--ram-gold) 40%, var(--border))" }}>
            <MapPin className="mx-auto h-6 w-6" style={{ color: "var(--ram-gold-ink)" }} />
            <p className="mt-2 text-sm font-bold" style={{ color: "var(--ram-ink)" }}>
              {ar ? "محتاجين موقعك عشان نجيب مواقيت حقيقية" : "We need your location for real times"}
            </p>
            <button onClick={detectLocation} disabled={locBusy} className="mt-3 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold" style={{ background: "var(--ram-deep)", color: "var(--ram-on-deep)" }}>
              {locBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
              {ar ? "فعّل موقعي" : "Use my location"}
            </button>
            <select
              onChange={(e) => { if (e.target.value) pickCity(e.target.value); }}
              defaultValue=""
              aria-label={ar ? "اختيار المحافظة" : "Pick governorate"}
              className="mt-3 w-full rounded-2xl px-4 py-2.5 text-sm font-bold"
              style={{ background: "var(--background)", border: "1px solid color-mix(in srgb, var(--ram-gold) 45%, transparent)", color: "var(--ram-ink)" }}
            >
              <option value="" disabled>{ar ? "أو اختار محافظتك" : "Or pick your governorate"}</option>
              {EGYPT_CITIES.map((c) => <option key={c.id} value={c.id}>{ar ? c.ar : c.en}</option>)}
            </select>
            {locError && <p className="mt-2 text-[11px] text-destructive">{locError}</p>}
          </section>
        )}

        <NextPrayerCard times={times} now={now} lang={lang} loading={loadingTimes && !times} ramadan />
        <RamadanPrayerStrip
          times={times} now={now} lang={lang} log={log} today={today}
          onToggle={(p: PrayerName) => {
            const next = togglePrayer(today, p);
            setLogState(next);
            scheduleLogPush(next);
            scheduleStatsPush();
          }}
        />

        {iftarMs !== null && (
          <div className="flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: "var(--ram-lav)", border: "1px solid color-mix(in srgb, var(--ram-gold) 45%, transparent)" }}>
            <span className="flex items-center gap-2 text-[12px] font-bold" style={{ color: "var(--ram-on-lav)" }}>
              <Moon className="h-4 w-4" style={{ color: "var(--ram-gold-ink)" }} />
              {ar ? "باقي على الإفطار" : "Iftar in"}
            </span>
            <span className="font-mono text-lg font-black tabular-nums" dir="ltr" style={{ color: "var(--ram-on-lav)" }}>{fmtCountdown(iftarMs)}</span>
          </div>
        )}

        {/* ---------------- الإمساكية ---------------- */}
        <section id="imsakiya" className="rounded-3xl border p-5" style={{ background: "var(--card)", borderColor: "color-mix(in srgb, var(--ram-gold) 40%, var(--border))", boxShadow: "0 14px 34px -26px rgba(36,20,63,.6)" }}>
          <SectionHead icon={CalendarDays} title={ar ? "إمساكية رمضان" : "Ramadan imsakiya"} sub={ar ? `أيام رمضان ${season.year} هـ` : `Ramadan ${season.year} AH`} />

          {calLoading && (
            <div className="flex items-center justify-center gap-2 py-6 text-xs" style={{ color: "var(--muted-foreground)" }}>
              <Loader2 className="h-4 w-4 animate-spin" /> {ar ? "بنجيب مواقيت رمضان من موقعك..." : "Loading times..."}
            </div>
          )}
          {calError && <p className="py-4 text-center text-xs text-destructive">{calError}</p>}

          {shownRow && (
            <>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {[
                  { k: ar ? "الإمساك" : "Imsak", v: shownRow.imsak },
                  { k: ar ? "الفجر" : "Fajr", v: shownRow.fajr },
                  { k: ar ? "المغرب / الإفطار" : "Maghrib", v: shownRow.maghrib },
                  { k: ar ? "العشاء" : "Isha", v: shownRow.isha },
                ].map((x) => (
                  <div key={x.k} className="rounded-2xl px-1 py-2.5 text-center" style={{ background: "color-mix(in srgb, var(--ram-gold) 10%, var(--card))", border: "1px solid color-mix(in srgb, var(--ram-gold) 30%, transparent)" }}>
                    <div className="text-[10px] font-bold" style={{ color: "var(--ram-gold-ink)" }}>{x.k}</div>
                    <div className="mt-1 font-mono text-[15px] font-black tabular-nums" dir="ltr" style={{ color: "var(--ram-ink)" }}>{x.v}</div>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-center text-[10px]" style={{ color: "var(--muted-foreground)" }}>
                {season.isNow
                  ? (ar ? "مواقيت النهاردة من موقعك وطريقة حسابك" : "Today's times from your location and method")
                  : (ar ? `أول أيام رمضان ${shownRow.date} — مواقيت حقيقية من موقعك` : `First day ${shownRow.date}`)}
              </p>

              <div className="mt-4 overflow-hidden rounded-2xl" style={{ border: "1px solid color-mix(in srgb, var(--border) 90%, transparent)" }}>
                <table className="ram-table">
                  <thead>
                    <tr>
                      <th>{ar ? "اليوم" : "Day"}</th>
                      <th>{ar ? "التاريخ" : "Date"}</th>
                      <th>{ar ? "الإمساك" : "Imsak"}</th>
                      <th>{ar ? "الفجر" : "Fajr"}</th>
                      <th>{ar ? "الإفطار" : "Iftar"}</th>
                      <th>{ar ? "العشاء" : "Isha"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {days.map((d) => (
                      <tr key={d.key} className={d.key === today ? "ram-today" : ""}>
                        <td className="font-black">{d.day}</td>
                        <td dir="ltr">{d.date}</td>
                        <td dir="ltr">{d.imsak}</td>
                        <td dir="ltr">{d.fajr}</td>
                        <td dir="ltr">{d.maghrib}</td>
                        <td dir="ltr">{d.isha}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-center text-[10px] leading-relaxed" style={{ color: "var(--muted-foreground)" }}>
                {ar
                  ? `المواقيت محسوبة لموقعك (${loc?.label || (loc ? `${loc.lat.toFixed(2)}, ${loc.lon.toFixed(2)}` : "")}) بطريقة ${settings.method === 5 ? "الهيئة المصرية العامة للمساحة" : settings.method === 4 ? "أم القرى" : settings.method === 3 ? "رابطة العالم الإسلامي" : "ISNA"} — من aladhan.com`
                  : "Real times for your saved location from aladhan.com"}
              </p>
            </>
          )}
        </section>

        <KhatmaCard ar={ar} quran={quran} setQuran={setQuran} daysLeft={season.isNow ? Math.max(1, season.days - (season.dayNumber || 1) + 1) : season.days} flash={flash} />
        <ChallengesCard ar={ar} log={ramadanLog} setLog={setRamadanLog} today={today} />
        <AyahDuaCard ar={ar} flash={flash} />

        <button onClick={turnOff} className="mx-auto flex items-center gap-2 rounded-full px-4 py-2 text-[11px] font-bold" style={{ border: "1px solid color-mix(in srgb, var(--ram-gold) 45%, transparent)", color: "var(--ram-gold-ink)" }}>
          <X className="h-3.5 w-3.5" /> {ar ? "إرجاع الموقع لشكله العادي" : "Back to normal look"}
        </button>
      </main>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2 text-xs font-bold shadow-lg" style={{ background: "var(--ram-royal)", color: "#FBF5EA" }}>
          {toast}
        </div>
      )}
    </div>
  );
}

function SectionHead({ icon: Icon, title, sub }: { icon: any; title: string; sub?: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl" style={{ background: "var(--ram-lav)", color: "var(--ram-on-lav)" }}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[14px] font-black" style={{ color: "var(--ram-ink)" }}>{title}</div>
        {sub && <div className="text-[10.5px]" style={{ color: "var(--muted-foreground)" }}>{sub}</div>}
      </div>
    </div>
  );
}

function KhatmaCard({ ar, quran, setQuran, daysLeft, flash }: {
  ar: boolean;
  quran: ReturnType<typeof getQuran>;
  setQuran: (q: any) => void;
  daysLeft: number;
  flash: (m: string) => void;
}) {
  const done = quran.juzDone.length;
  const remaining = 30 - done;
  const pct = Math.round((done / 30) * 100);
  const plan = dailyPlan(remaining, daysLeft);
  const R = 34;
  const C = 2 * Math.PI * R;

  return (
    <section id="khatma" className="rounded-3xl border p-5" style={{ background: "var(--card)", borderColor: "color-mix(in srgb, var(--ram-gold) 40%, var(--border))", boxShadow: "0 14px 34px -26px rgba(36,20,63,.6)" }}>
      <SectionHead icon={BookOpen} title={ar ? "ختمة القرآن" : "Quran khatma"} sub={ar ? "كل جزء بتعلّمه بيتحفظ على جهازك" : "Saved on your device"} />

      <div className="mt-4 flex items-center gap-4">
        <div className="relative h-[86px] w-[86px] shrink-0">
          <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
            <circle cx="40" cy="40" r={R} fill="none" stroke="var(--track)" strokeWidth="7" />
            <circle
              cx="40" cy="40" r={R} fill="none" stroke="var(--ram-gold)" strokeWidth="7" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={C - (C * pct) / 100}
              style={{ transition: "stroke-dashoffset 500ms ease" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[17px] font-black" style={{ color: "var(--ram-ink)" }}>{pct}%</span>
            <span className="text-[9px]" style={{ color: "var(--muted-foreground)" }}>{ar ? "من الختمة" : "of khatma"}</span>
          </div>
        </div>
        <div className="flex-1 space-y-1">
          <div className="text-[13px] font-black" style={{ color: "var(--ram-ink)" }}>
            {ar ? `خلّصت ${done} من ٣٠ جزء` : `${done} of 30 juz done`}
          </div>
          <div className="text-[11.5px]" style={{ color: "var(--muted-foreground)" }}>
            {ar ? `باقي ${remaining} جزء` : `${remaining} juz left`}
          </div>
          <div className="rounded-xl px-2.5 py-1.5 text-[11px] font-bold" style={{ background: "var(--ram-lav)", color: "var(--ram-on-lav)" }}>
            {ar ? `خطتك: ${plan.juzPerDay} في اليوم (${daysLeft} يوم باقي)` : `Plan: ${plan.juzPerDay} / day`}
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-6 gap-1.5">
        {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => {
          const isDone = quran.juzDone.includes(j);
          return (
            <button
              key={j}
              onClick={() => {
                const next = toggleJuz(j);
                setQuran(next);
                flash(ar ? (isDone ? `شيلنا الجزء ${j}` : `تم الجزء ${j} ✓`) : (isDone ? `Removed juz ${j}` : `Juz ${j} done ✓`));
              }}
              aria-pressed={isDone}
              aria-label={ar ? `الجزء ${j}` : `Juz ${j}`}
              className="flex h-10 items-center justify-center rounded-xl text-[12px] font-black transition-colors"
              style={isDone
                ? { background: "var(--ram-deep)", color: "var(--ram-on-deep)", border: "1px solid var(--ram-gold)" }
                : { background: "var(--background)", color: "var(--ram-ink)", border: "1px solid color-mix(in srgb, var(--border) 90%, transparent)" }}
            >
              {isDone ? <CheckCircle2 className="h-3.5 w-3.5" /> : j}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-center text-[10px]" style={{ color: "var(--muted-foreground)" }}>
        {ar ? "اضغط الجزء اللي خلصته — والتقدم بيتحفظ لوحده." : "Tap a juz you finished — progress saves itself."}
      </p>
    </section>
  );
}

function ChallengesCard({ ar, log, setLog, today }: {
  ar: boolean;
  log: Record<string, RamadanDay>;
  setLog: (l: Record<string, RamadanDay>) => void;
  today: string;
}) {
  const day = log[today] || ({} as RamadanDay);
  const score = challengeScore(day);
  const toggle = (id: keyof RamadanDay) => setLog(toggleRamadanField(today, id));
  const achievements = fullDays(log);
  const ticks = totalTicks(log);

  return (
    <section id="challenges" className="rounded-3xl border p-5" style={{ background: "var(--card)", borderColor: "color-mix(in srgb, var(--ram-gold) 40%, var(--border))", boxShadow: "0 14px 34px -26px rgba(36,20,63,.6)" }}>
      <div className="flex items-start justify-between gap-2">
        <SectionHead icon={Trophy} title={ar ? "تحديات رمضان" : "Ramadan challenges"} sub={ar ? "كل يوم ٧ تحديات" : "7 daily challenges"} />
        <div className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black" style={{ background: "var(--ram-lav)", color: "var(--ram-on-lav)" }}>
          {score}/7
        </div>
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full" style={{ background: "var(--track)" }}>
        <div className="h-full rounded-full ram-fill transition-[width] duration-500" style={{ width: `${(score / 7) * 100}%` }} />
      </div>

      <ul className="mt-3 space-y-1.5">
        {RAMADAN_CHALLENGES.map((c) => {
          const on = !!day[c.id];
          return (
            <li key={c.id}>
              <button
                onClick={() => toggle(c.id)}
                aria-pressed={on}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-start transition-colors"
                style={on
                  ? { background: "color-mix(in srgb, var(--ram-gold) 16%, var(--card))", border: "1px solid color-mix(in srgb, var(--ram-gold) 45%, transparent)" }
                  : { background: "var(--background)", border: "1px solid color-mix(in srgb, var(--border) 90%, transparent)" }}
              >
                {on
                  ? <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: "var(--ram-gold-ink)" }} />
                  : <Circle className="h-5 w-5 shrink-0" style={{ color: "color-mix(in srgb, var(--muted-foreground) 55%, transparent)" }} />}
                <span className="flex-1">
                  <span className="block text-[12.5px] font-bold" style={{ color: on ? "var(--ram-ink)" : "var(--foreground)" }}>
                    {ar ? c.ar : c.en}
                  </span>
                  <span className="block text-[10px]" style={{ color: "var(--muted-foreground)" }}>{c.hintAr}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {RAMADAN_EXTRAS.map((x) => {
          const on = !!day[x.id];
          return (
            <button
              key={x.id}
              onClick={() => toggle(x.id)}
              aria-pressed={on}
              className="rounded-full px-3 py-1.5 text-[11px] font-bold"
              style={on
                ? { background: "var(--ram-deep)", color: "var(--ram-on-deep)" }
                : { background: "var(--background)", color: "var(--ram-ink)", border: "1px solid color-mix(in srgb, var(--border) 90%, transparent)" }}
            >
              {on ? "✓ " : ""}{ar ? x.ar : x.en}
            </button>
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-2xl px-3 py-2 text-center" style={{ background: "var(--ram-lav)" }}>
          <div className="text-[16px] font-black" style={{ color: "var(--ram-deep)" }}>{achievements}</div>
          <div className="text-[10px]" style={{ color: "var(--muted-foreground)" }}>{ar ? "يوم كامل" : "full days"}</div>
        </div>
        <div className="rounded-2xl px-3 py-2 text-center" style={{ background: "var(--ram-lav)" }}>
          <div className="text-[16px] font-black" style={{ color: "var(--ram-deep)" }}>{ticks}</div>
          <div className="text-[10px]" style={{ color: "var(--muted-foreground)" }}>{ar ? "إنجاز متسجل" : "achievements"}</div>
        </div>
      </div>
    </section>
  );
}

function AyahDuaCard({ ar, flash }: { ar: boolean; flash: (m: string) => void }) {
  const verse = useMemo(() => dailyVerse(), []);
  const dua = useMemo(() => dailyDua(), []);

  const copy = async (t: typeof verse) => {
    const text = `${t.text}\n${verseRef(t)}`;
    try { await navigator.clipboard.writeText(text); flash(ar ? "تم النسخ ✓" : "Copied ✓"); }
    catch { flash(ar ? "تعذّر النسخ" : "Copy failed"); }
  };

  const share = async (t: typeof verse, title: string) => {
    const text = `${title}\n${t.text}\n${verseRef(t)}`;
    try {
      if (navigator.share) await navigator.share({ title: "صلاتك", text });
      else { await navigator.clipboard.writeText(text); flash(ar ? "تم النسخ ✓" : "Copied ✓"); }
    } catch {}
  };

  return (
    <section id="ayah" className="rounded-3xl border p-5" style={{ background: "var(--card)", borderColor: "color-mix(in srgb, var(--ram-gold) 40%, var(--border))", boxShadow: "0 14px 34px -26px rgba(36,20,63,.6)" }}>
      <div className="flex items-center justify-between gap-2">
        <SectionHead icon={Star} title={ar ? "آية ودعاء اليوم" : "Verse & dua of the day"} />
        <div className="flex shrink-0 gap-1">
          <button onClick={() => copy(verse)} aria-label={ar ? "نسخ الآية" : "Copy verse"} className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: "var(--ram-lav)", color: "var(--ram-on-lav)" }}>
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => share(verse, ar ? "آية اليوم" : "Verse of the day")} aria-label={ar ? "مشاركة الآية" : "Share verse"} className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: "var(--ram-lav)", color: "var(--ram-on-lav)" }}>
            <Share2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="relative mt-4 overflow-hidden rounded-2xl px-4 py-5" style={{ background: "linear-gradient(150deg, #4A2F6B 0%, #392456 60%, #24143F 100%)" }}>
        <IslamicOrnament className="pointer-events-none absolute -right-6 -top-8 h-32 w-32" opacity={0.16} />
        <Crescent className="pointer-events-none absolute left-2 bottom-2 h-8 w-8 opacity-70" fill="var(--ram-gold-light)" />
        <p className="ram-verse relative" dir="rtl" style={{ color: "#FBF5EA" }}>{verse.text}</p>
        <p className="relative mt-3 text-center text-[11px] font-bold" style={{ color: "var(--ram-gold-light)" }}>{verseRef(verse)}</p>
      </div>

      <div className="mt-3 rounded-2xl px-4 py-4" style={{ background: "color-mix(in srgb, var(--ram-gold) 9%, var(--card))", border: "1px solid color-mix(in srgb, var(--ram-gold) 32%, transparent)" }}>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[10px] font-black uppercase tracking-wider" style={{ color: "var(--ram-gold-ink)" }}>{ar ? "دعاء اليوم" : "Dua of the day"}</span>
          <button onClick={() => copy(dua)} className="text-[10px] font-bold" style={{ color: "var(--ram-gold-ink)" }}>{ar ? "نسخ" : "Copy"}</button>
        </div>
        <p className="ram-verse" dir="rtl" style={{ fontSize: "1.18rem", lineHeight: 2 }}>{dua.text}</p>
        <p className="mt-2 text-center text-[10.5px] font-bold" style={{ color: "var(--ram-gold-ink)" }}>{verseRef(dua)}</p>
      </div>

      <p className="mt-2 text-center text-[9.5px] leading-relaxed" style={{ color: "var(--muted-foreground)" }}>
        {ar ? "النصوص من رسم المصحف العثماني (Al Quran Cloud) — والمرجع مكتوب مع كل نص." : "Text from the Uthmani mushaf via Al Quran Cloud, with its reference."}
      </p>
    </section>
  );
}
