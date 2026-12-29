import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays, ChevronLeft, ChevronRight, Flower2, History as HistoryIcon, Leaf, Sparkles, Loader2, Share2,
} from "lucide-react";
import { getLog, getSettings, type PrayerLog } from "@/lib/storage";
import { todayKey } from "@/lib/prayer";
import {
  loadLocalGarden, saveLocalGarden, saveCloudGarden, syncGarden,
  growthPoints, stageProgress, placeFlower, currentSeason, autoDecorate, clearDecorations,
  dayState, streakDays, recentDays, yearGarden,
  STAGES, FLOWERS, SEASON_LABEL, GARDEN_SLOTS,
  type GardenState, type GardenEvent, type Season,
} from "@/lib/garden";
import { GardenScene } from "@/components/GardenScene";
import { shareMyStreakCard } from "@/lib/share-card";
import { LeafBranch } from "@/components/botanical";
import { MihrabArch, LuxRule, LockOrnament, GrowthStrip } from "@/components/garden-lux";
import { FLOWER_ART, STAGE_ART, newestBloom } from "@/lib/flower-art";
import salatiLogo from "@/assets/salati-logo.png";

export const Route = createFileRoute("/garden")({
  head: () => ({
    meta: [
      { title: "حديقتي — صلاتك" },
      { name: "description", content: "حديقة المواظبة في تطبيق صلاتك: شاهد حديقتك تنمو مع كل صلاة في وقتها، وزيّنها بالأزهار الموسمية." },
      { property: "og:title", content: "حديقتي — صلاتك" },
      { property: "og:description", content: "شاهد حديقتك تنمو مع كل صلاة في وقتها، وزيّنها بالأزهار الموسمية." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "حديقتي — صلاتك" },
      { name: "twitter:description", content: "شاهد حديقتك تنمو مع كل صلاة في وقتها، وزيّنها بالأزهار الموسمية." },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap",
      },
    ],
  }),
  component: GardenPage,
});

const T = {
  title: { ar: "حديقة المواظبة", en: "Consistency Garden" },
  points: { ar: "نقاط النمو", en: "Growth points" },
  seasonFlowers: { ar: "الأزهار الموسمية", en: "Seasonal flowers" },
  seasonFlowersHint: { ar: "اختر زهرة ثم اضغط أي بقعة في الحديقة لزرعها — اضغط زهرة مزروعة لإزالتها.", en: "Pick a flower, then tap any spot in the garden to plant it — tap a planted flower to remove it." },
  needStage: { ar: "أزهار جديدة تُفتح تلقائياً كلما نمت حديقتك — واصل صلواتك! 🌱", en: "New flowers unlock automatically as your garden grows — keep praying! 🌱" },
  autoDecorate: { ar: "الزخرفة التلقائية", en: "Auto-decorate" },
  clearDecor: { ar: "مسح الزينة", en: "Clear" },
  placedCount: { ar: "مزروع", en: "planted" },
  decoratedMsg: { ar: "وزّعنا أزهارك على الحديقة ✨", en: "Your flowers are spread across the garden ✨" },
  clearedMsg: { ar: "تم مسح الزينة — الأزهار المفتوحة ما زالت محفوظة", en: "Decorations cleared — unlocked flowers are kept" },
  history: { ar: "تاريخ الحديقة", en: "Garden history" },
  yearGarden: { ar: "حديقة السنة", en: "Year garden" },
  yearHint: { ar: "كل يوم نقطة — الشهور مواسم.", en: "Every day is a dot — the months are the seasons." },
  legendFull: { ar: "يوم كامل", en: "Full day" },
  legendPartial: { ar: "ناقص", en: "Missed" },
  legendNone: { ar: "لا صلاة", en: "Nothing" },
  emptyHistory: { ar: "لا أحداث بعد — صلِّ لتزرع البذرة الأولى.", en: "No events yet — pray to plant your first seed." },
  loading: { ar: "جاري تحضير حديقتك...", en: "Preparing your garden..." },
};

type Lang = "ar" | "en";

function eventView(e: GardenEvent, lang: Lang): { icon: typeof Leaf; text: string } {
  if (e.type === "created") return { icon: Sparkles, text: lang === "ar" ? "🌱 بدأت حديقتك" : "🌱 Your garden was planted" };
  if (e.type === "stage") {
    const d = STAGES[Number(e.ref) - 1];
    return { icon: Leaf, text: lang === "ar" ? `نمت حديقتك إلى: ${d?.ar ?? e.ref}` : `Garden grew into: ${d?.en ?? e.ref}` };
  }
  if (e.type === "flower") {
    const f = FLOWERS.find((x) => x.id === e.ref);
    return { icon: Flower2, text: lang === "ar" ? `زهرة جديدة: ${f?.ar ?? e.ref}` : `New flower: ${f?.en ?? e.ref}` };
  }
  return { icon: Flower2, text: lang === "ar" ? "زيّنت حديقتك بالأزهار" : "You decorated your garden" };
}

function GardenPage() {
  const [mounted, setMounted] = useState(false);
  const [lang, setLang] = useState<Lang>("ar");
  const [season, setSeason] = useState<Season>("spring");
  const [state, setState] = useState<GardenState | null>(null);
  const [log, setLog] = useState<PrayerLog>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dark, setDark] = useState(false);

  const t = useCallback((k: keyof typeof T) => T[k][lang], [lang]);

  useEffect(() => {
    let l: Lang = "ar";
    try {
      const st = getSettings();
      l = st.lang;
      // The garden route is opened directly (not through the home shell), so it
      // applies the stored theme itself - same as the assistant route does.
      setDark(!!st.dark);
      document.documentElement.classList.toggle("dark", !!st.dark);
      document.documentElement.lang = st.lang;
      document.documentElement.dir = st.lang === "ar" ? "rtl" : "ltr";
    } catch {}
    setMounted(true);
    setLang(l);
    setSeason(currentSeason());
    const stored = getLog();
    setLog(stored);
    syncGarden(stored)
      .then((r) => {
        setState(r.state);
        setLog(stored);
        if (r.stageUp.length || r.unlocked.length) {
          const parts: string[] = [];
          if (r.stageUp.length) {
            const top = STAGES[r.state.stage - 1];
            parts.push(l === "ar" ? `حديقتك نمت إلى ${top.ar}!` : `Your garden grew into ${top.en}!`);
          }
          for (const id of r.unlocked) {
            const f = FLOWERS.find((x) => x.id === id);
            if (f) parts.push(l === "ar" ? `زهرة جديدة: ${f.ar} 🌸` : `New flower: ${f.en} 🌸`);
          }
          setNotice(parts.join(" • "));
          setTimeout(() => setNotice(null), 5000);
        }
      })
      .catch(() => setState(loadLocalGarden()));
  }, []);

  const points = useMemo(() => (mounted ? growthPoints(log) : 0), [log, mounted]);
  const prog = useMemo(() => stageProgress(points), [points]);
  const stageDef = STAGES[prog.stage - 1];
  const seasonLabel = SEASON_LABEL[season];

  const applyState = useCallback((next: GardenState) => {
    setState(next);
    saveLocalGarden(next);
    saveCloudGarden(next).catch(() => {});
  }, []);

  const onSlotTap = useCallback((slotId: string) => {
    if (!state || !selected) return;
    const existing = state.placements[slotId] ?? null;
    if (existing === selected) {
      applyState(placeFlower(state, slotId, null));
      setSelected(null);
    } else {
      applyState(placeFlower(state, slotId, selected));
    }
  }, [state, selected, applyState]);

  const onAutoDecorate = useCallback(() => {
    if (!state) return;
    applyState(autoDecorate(state));
    setNotice(lang === "ar" ? T.decoratedMsg.ar : T.decoratedMsg.en);
    setTimeout(() => setNotice(null), 4000);
  }, [state, applyState, lang]);

  const onClearDecor = useCallback(() => {
    if (!state) return;
    applyState(clearDecorations(state));
    setNotice(lang === "ar" ? T.clearedMsg.ar : T.clearedMsg.en);
    setTimeout(() => setNotice(null), 4000);
  }, [state, applyState, lang]);

  const placedCount = useMemo(
    () => GARDEN_SLOTS.filter((s) => state?.placements[s.id]).length,
    [state],
  );

  const history = useMemo(() => (state ? [...state.events].reverse().slice(0, 30) : []), [state]);

  const today = useMemo(() => dayState(log[todayKey(new Date())]), [log]);
  const streak = useMemo(() => streakDays(log), [log]);
  const [cardBusy, setCardBusy] = useState(false);
  const [cardMsg, setCardMsg] = useState<string | null>(null);
  const shareCard = async () => {
    if (cardBusy) return;
    setCardBusy(true); setCardMsg(null);
    const result = await shareMyStreakCard(streak, Object.keys(log || {}).length);
    setCardBusy(false);
    setCardMsg(
      result === "shared" ? "تمت المشاركة." :
      result === "downloaded" ? "الصورة اتنزلت على جهازك." :
      "متعذّر المشاركة، جرّب تاني.",
    );
  };
  const missedLeaves = useMemo(
    () => Math.min(3, recentDays(log, 7).filter((d) => d.state === "partial").length),
    [log],
  );
  const year = useMemo(() => yearGarden(log, new Date().getFullYear()), [log]);

  const bloom = useMemo(() => newestBloom(state?.flowers ?? []), [state?.flowers]);
  const heroArt = prog.stage <= 3 ? STAGE_ART[prog.stage] : bloom.src;

  if (!mounted || !state) {
    return (
      <div className="garden-lux flex min-h-screen flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">{T.loading.ar}</p>
      </div>
    );
  }

  const BackIcon = lang === "ar" ? ChevronRight : ChevronLeft;

  return (
    <div className="garden-lux min-h-screen pb-16">
      {/* ---------- header: app mark inside a botanical mihrab arch ---------- */}
      <header className="relative overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(160deg,#0B513B_0%,#073F32_58%,#06362B_100%)]" />
        <div aria-hidden="true" className="pointer-events-none absolute -start-10 -top-8 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(198,164,90,.22)_0%,rgba(198,164,90,0)_70%)]" />
        <div aria-hidden="true" className="pointer-events-none absolute -end-8 top-6 h-32 w-32 rounded-full bg-[radial-gradient(circle,rgba(198,164,90,.16)_0%,rgba(198,164,90,0)_70%)]" />

        <div className="relative mx-auto grid max-w-2xl grid-cols-[auto_1fr_auto] items-center gap-3 px-4 pb-4 pt-4">
          <Link
            to="/"
            aria-label="Home"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--gold)_55%,transparent)] bg-[rgba(248,242,229,.08)] text-[#F8F2E5] transition hover:bg-[rgba(248,242,229,.16)]"
          >
            <BackIcon className="h-4 w-4" />
          </Link>

          <div className="flex items-center justify-center gap-2.5">
            <MihrabArch className="h-[52px] w-[44px] shrink-0" gold="#C6A45A" wash="#F8F2E5">
              <img src={salatiLogo} alt="" className="h-full w-full scale-[.82] object-contain" />
            </MihrabArch>
            <h1 className="text-[16px] font-bold leading-tight text-[#F8F2E5]">{t("title")}</h1>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full border border-[color-mix(in_srgb,var(--gold)_60%,transparent)] bg-[rgba(248,242,229,.07)] px-2.5 py-1 text-[10px] font-semibold text-[#E7D5A8]">
            {seasonLabel.emoji} {lang === "ar" ? seasonLabel.ar : seasonLabel.en}
          </span>
        </div>
        <div aria-hidden="true" className="relative h-px w-full bg-[linear-gradient(90deg,transparent_0%,rgba(198,164,90,.85)_50%,transparent_100%)]" />
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
        {/* ---------- hero: the seed card ---------- */}
        <section className="lux-card overflow-hidden">
          <div className="relative p-4">
            <LeafBranch
              variant="pair"
              flip
              className="pointer-events-none absolute -end-4 -top-3 h-24 w-20 opacity-[.22]"
            />
            <div className="relative flex items-center gap-3.5">
              <MihrabArch className="h-[148px] w-[116px] shrink-0">
                <img src={heroArt} alt="" className="h-full w-full scale-[1.14] object-contain" />
              </MihrabArch>

              <div className="min-w-0 flex-1">
                <h2 className="text-[21px] font-bold leading-tight text-foreground">{lang === "ar" ? stageDef.ar : stageDef.en}</h2>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  {lang === "ar" ? stageDef.descAr : stageDef.descEn}
                </p>

                {/* points live in their own card */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-baseline gap-2 rounded-2xl border border-[color-mix(in_srgb,var(--gold)_45%,transparent)] bg-[var(--primary-soft)] px-3 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,.5)]">
                    <span className="text-[10px] font-semibold text-muted-foreground">{t("points")}</span>
                    <span className="text-lg font-black leading-none text-primary">{points}</span>
                  </div>
                  <button onClick={shareCard} disabled={cardBusy}
                    className="inline-flex items-center gap-1 rounded-2xl border border-[color-mix(in_srgb,var(--gold)_55%,transparent)] bg-[color-mix(in_srgb,var(--gold)_14%,var(--card))] px-2.5 py-1.5 text-[10px] font-bold text-[color-mix(in_srgb,var(--gold)_70%,var(--foreground))] disabled:opacity-60">
                    {cardBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Share2 className="h-3 w-3" />}
                    {lang === "ar" ? "كارت السلسلة" : "Streak card"}
                  </button>
                </div>
              </div>
            </div>

            <div className="relative mt-4">
              <div className="lux-track h-2.5 w-full overflow-hidden rounded-full">
                <div
                  className="lux-fill h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.round(prog.pct * 100)}%` }}
                />
              </div>
              {cardMsg && <p className="mt-1 text-[10px] font-bold text-primary">{cardMsg}</p>}
              <p className="mt-1.5 text-[10px] font-semibold text-muted-foreground">
                {prog.next
                  ? (lang === "ar" ? `${Math.max(0, prog.next.threshold - points)} نقطة حتى ${prog.next.ar}` : `${Math.max(0, prog.next.threshold - points)} points to ${prog.next.en}`)
                  : (lang === "ar" ? "أقصى مرحلة — حديقتك مكتملة! 🌿" : "Max stage — your garden is complete! 🌿")}
              </p>
            </div>
          </div>

          <LuxRule className="mx-4" />
          <GrowthStrip stage={prog.stage} bloomSrc={bloom.src} label={lang === "ar" ? stageDef.ar : stageDef.en} />
        </section>

        {/* ---------- the garden itself ---------- */}
        <section className="lux-card overflow-hidden">
          <div className="relative">
            <GardenScene
              stage={prog.stage}
              season={season}
              placements={state.placements}
              onSlotTap={selected ? onSlotTap : undefined}
              placementMode={!!selected}
              selectedFlower={selected}
              dark={dark}
              dayState={today}
              streak={streak}
              missedLeaves={missedLeaves}
            />

          </div>
        </section>

        {/* ---------- placement hint ---------- */}
        {selected && (
          <div className="flex items-center gap-3 rounded-2xl border border-[color-mix(in_srgb,var(--gold)_55%,transparent)] bg-[color-mix(in_srgb,var(--gold)_12%,var(--card))] p-4 shadow-[var(--shadow-card)]">
            <Sparkles className="h-5 w-5 shrink-0 text-[var(--gold)]" />
            <p className="flex-1 text-[12px] font-medium leading-relaxed text-foreground/90">
              {lang === "ar"
                ? "اختر مكانًا في الحديقة لزرع الزهرة — اضغط الزهرة نفسها لإزالتها."
                : "Pick a spot in the garden to plant the flower — tap the same flower again to remove it."}
            </p>
            <button
              onClick={() => setSelected(null)}
              className="rounded-full border border-[color-mix(in_srgb,var(--gold)_45%,transparent)] bg-[var(--card)] px-3 py-1.5 text-[11px] font-bold text-foreground transition hover:bg-[var(--accent)]"
            >
              {lang === "ar" ? "إلغاء" : "Cancel"}
            </button>
          </div>
        )}

        {/* ---------- seasonal flowers ---------- */}
        <section className="lux-card p-4">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-bold text-foreground">{t("seasonFlowers")}</h2>
            <LuxRule className="min-w-0 flex-1" />
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">{t("seasonFlowersHint")}</p>

          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {FLOWERS.map((f) => {
              const unlocked = state.flowers.includes(f.id);
              const active = selected === f.id;
              const art = FLOWER_ART[f.id];
              return (
                <button
                  key={f.id}
                  disabled={!unlocked}
                  aria-pressed={active}
                  onClick={() => setSelected(active ? null : f.id)}
                  className={`lux-tile relative flex flex-col items-center gap-1 px-1.5 pb-2 pt-2 text-center ${
                    unlocked ? "lux-tile--open" : "lux-tile--locked"
                  } ${active ? "lux-tile--active" : ""}`}
                >
                  <span className="relative flex h-[70px] w-full items-center justify-center">
                    <img
                      src={unlocked ? art.tile : art.tileLocked}
                      alt=""
                      loading="lazy"
                      className="h-full w-auto object-contain drop-shadow-[0_5px_8px_rgba(7,63,50,.14)]"
                    />
                    {!unlocked && <LockOrnament className="absolute end-0 top-0 h-[18px] w-[18px]" />}
                  </span>
                  <span className="text-[11px] font-bold leading-tight text-foreground">{lang === "ar" ? f.ar : f.en}</span>
                  {!unlocked && (
                    <span className="text-[9px] font-semibold text-muted-foreground">
                      {lang === "ar" ? `المرحلة ${f.unlockStage}` : `Stage ${f.unlockStage}`}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {state.flowers.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-[color-mix(in_srgb,var(--gold)_30%,transparent)] bg-[var(--secondary)] p-3 text-center text-[11px] font-bold text-muted-foreground">
              {t("needStage")}
            </p>
          ) : (
            <div className="mt-3 flex gap-2">
              <button onClick={onAutoDecorate} className="lux-btn-emerald flex-1">
                <Sparkles className="h-4 w-4" /> {t("autoDecorate")}
              </button>
              <button onClick={onClearDecor} className="lux-btn-ivory">
                {t("clearDecor")}
              </button>
            </div>
          )}

          {state.flowers.length > 0 && (
            <p className="mt-2 text-center text-[10px] font-semibold text-muted-foreground">
              {placedCount > 0
                ? (lang === "ar" ? `${placedCount} من ${GARDEN_SLOTS.length} مكان مزروع` : `${placedCount}/${GARDEN_SLOTS.length} spots planted`)
                : (lang === "ar" ? "لا شيء مزروع بعد — اختر زهرة وابدأ الزرع" : "Nothing planted yet — pick a flower to start")}
            </p>
          )}
        </section>

        {/* ---------- year garden ---------- */}
        <section className="lux-card p-4">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--gold)_45%,transparent)] bg-[var(--primary-soft)] text-primary">
              <CalendarDays className="h-3.5 w-3.5" />
            </span>
            <h2 className="text-sm font-bold text-foreground">{t("yearGarden")}</h2>
            <LuxRule className="min-w-0 flex-1" />
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">{t("yearHint")}</p>

          <div className="mt-3 space-y-[5px]">
            {year.map((m) => {
              const season = currentSeason(new Date(new Date().getFullYear(), m.month, 15));
              return (
                <div key={m.month} className="flex items-center gap-1.5">
                  <span className="w-8 shrink-0 text-[9px] font-semibold text-muted-foreground">
                    {new Date(2026, m.month, 1).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US", { month: "short" })}
                  </span>
                  <span className={`year-season year-season--${season}`} aria-hidden="true" title={lang === "ar" ? SEASON_LABEL[season].ar : SEASON_LABEL[season].en} />
                  <div dir="rtl" className="flex flex-1 flex-wrap justify-start gap-[2px]">
                    {m.days.map((d) => (
                      <span
                        key={d.key}
                        title={`${d.key} · ${d.state}`}
                        className={`year-dot year-dot--${d.state} year-dot--${season}`}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-center gap-3 text-[9px] font-semibold text-muted-foreground">
            <span className="flex items-center gap-1"><span className="year-dot year-dot--full" />{t("legendFull")}</span>
            <span className="flex items-center gap-1"><span className="year-dot year-dot--partial" />{t("legendPartial")}</span>
            <span className="flex items-center gap-1"><span className="year-dot year-dot--none" />{t("legendNone")}</span>
          </div>
        </section>

        {/* ---------- history ---------- */}
        <section className="lux-card p-4">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--gold)_45%,transparent)] bg-[var(--primary-soft)] text-primary">
              <HistoryIcon className="h-3.5 w-3.5" />
            </span>
            <h2 className="text-sm font-bold text-foreground">{t("history")}</h2>
            <LuxRule className="min-w-0 flex-1" />
          </div>
          {history.length === 0 ? (
            <p className="mt-3 text-xs text-muted-foreground">{t("emptyHistory")}</p>
          ) : (
            <ol className="mt-3 space-y-2">
              {history.map((e) => {
                const v = eventView(e, lang);
                const Icon = v.icon;
                return (
                  <li key={e.id} className="flex items-center gap-3 rounded-2xl border border-[color-mix(in_srgb,var(--gold)_22%,var(--border))] bg-[color-mix(in_srgb,var(--card)_75%,var(--secondary))] p-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-primary">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="flex-1 text-[11px] font-bold text-foreground">{v.text}</span>
                    <span className="shrink-0 text-[10px] text-muted-foreground">
                      {new Date(e.at).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US", { day: "numeric", month: "short" })}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </main>

      {notice && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[color-mix(in_srgb,var(--gold)_60%,transparent)] bg-[linear-gradient(135deg,#0B513B,#073F32)] px-5 py-2.5 text-center text-[11px] font-bold text-[#F8F2E5] shadow-[0_16px_34px_-16px_rgba(7,63,50,.8)] animate-in fade-in">
          {notice}
        </div>
      )}
    </div>
  );
}
