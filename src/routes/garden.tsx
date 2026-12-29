import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeft, ChevronRight, Flower2, History as HistoryIcon, Leaf, Lock, Sparkles, Loader2,
} from "lucide-react";
import { getLog, getSettings, type PrayerLog } from "@/lib/storage";
import {
  loadLocalGarden, saveLocalGarden, saveCloudGarden, syncGarden,
  growthPoints, stageProgress, placeFlower, currentSeason, autoDecorate, clearDecorations,
  STAGES, FLOWERS, SEASON_LABEL, GARDEN_SLOTS,
  type GardenState, type GardenEvent, type Season,
} from "@/lib/garden";
import { GardenScene } from "@/components/GardenScene";
import { LeafBranch } from "@/components/botanical";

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
  }),
  component: GardenPage,
});

const T = {
  title: { ar: "حديقة المواظبة", en: "Consistency Garden" },
  points: { ar: "نقاط النمو", en: "Growth points" },
  seasonFlowers: { ar: "الأزهار الموسمية", en: "Seasonal flowers" },
  seasonFlowersHint: { ar: "اختر زهرة ثم اضغط أي بقعة في الحديقة لزرعها — اضغط زهرة مزروعة لإزالتها.", en: "Pick a flower, then tap any spot in the garden to plant it — tap a planted flower to remove it." },
  needStage: { ar: "أزهار جديدة تُفتح تلقائياً كلما نمت حديقتك — واصل صلواتك! 🌱", en: "New flowers unlock automatically as your garden grows — keep praying! 🌱" },
  autoDecorate: { ar: "زخرفة تلقائية", en: "Auto-decorate" },
  clearDecor: { ar: "مسح الزينة", en: "Clear" },
  placedCount: { ar: "مزروع", en: "planted" },
  decoratedMsg: { ar: "وزّعنا أزهارك على الحديقة ✨", en: "Your flowers are spread across the garden ✨" },
  clearedMsg: { ar: "تم مسح الزينة — الأزهار المفتوحة ما زالت محفوظة", en: "Decorations cleared — unlocked flowers are kept" },
  history: { ar: "تاريخ الحديقة", en: "Garden history" },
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

  if (!mounted || !state) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-gradient-to-b from-background to-secondary/30">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">{T.loading.ar}</p>
      </div>
    );
  }

  const BackIcon = lang === "ar" ? ChevronRight : ChevronLeft;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/30 pb-16">
      <header className="sticky top-0 z-20 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex h-9 w-9 items-center justify-center rounded-full text-foreground/70 hover:bg-accent" aria-label="Home">
            <BackIcon className="h-5 w-5" />
          </Link>
          <h1 className="text-base font-black text-foreground">{t("title")}</h1>
          <span className="rounded-full bg-primary-soft px-3 py-1 text-[10px] font-bold text-primary">
            {seasonLabel.emoji} {lang === "ar" ? seasonLabel.ar : seasonLabel.en}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
        {/* Scene + progress */}
        <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-card)]">
          <div className="relative">
            <GardenScene
              stage={prog.stage}
              season={season}
              placements={state.placements}
              onSlotTap={selected ? onSlotTap : undefined}
              placementMode={!!selected}
              selectedFlower={selected}
              dark={dark}
            />
            <LeafBranch variant="medium" className="pointer-events-none absolute -left-2 bottom-0 h-44 w-32" opacity={0.75} />
            <LeafBranch variant="medium" className="pointer-events-none absolute -right-2 top-8 h-36 w-28" flip opacity={0.65} />
          </div>
          <div className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-lg font-black text-foreground">{lang === "ar" ? stageDef.ar : stageDef.en}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">{lang === "ar" ? stageDef.descAr : stageDef.descEn}</div>
              </div>
              <div className="text-end">
                <div className="text-[10px] text-muted-foreground">{t("points")}</div>
                <div className="text-xl font-black text-primary">{points}</div>
              </div>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-secondary">
              <div className="h-full rounded-full bg-gradient-to-r from-primary to-gold transition-all" style={{ width: `${Math.round(prog.pct * 100)}%` }} />
            </div>
            <div className="mt-1 text-end text-[10px] text-muted-foreground">
              {prog.next
                ? (lang === "ar" ? `${Math.max(0, prog.next.threshold - points)} نقطة حتى ${prog.next.ar}` : `${Math.max(0, prog.next.threshold - points)} points to ${prog.next.en}`)
                : (lang === "ar" ? "أقصى مرحلة — حديقتك مكتملة! 🌿" : "Max stage — your garden is complete! 🌿")}
            </div>
          </div>
        </section>

        {/* Placement hint */}
        {selected && (
          <div className="flex items-center gap-3 rounded-2xl border border-gold/40 bg-gold/10 p-4">
            <Sparkles className="h-5 w-5 shrink-0 text-gold" />
            <p className="flex-1 text-sm font-medium text-foreground/90">
              {lang === "ar"
                ? "اختر مكانًا في الحديقة لزرع الزهرة — اضغط الزهرة نفسها لإزالتها."
                : "Pick a spot in the garden to plant the flower — tap the same flower again to remove it."}
            </p>
            <button
              onClick={() => setSelected(null)}
              className="rounded-full bg-background px-3 py-1.5 text-xs font-bold text-foreground hover:bg-accent"
            >
              {lang === "ar" ? "إلغاء" : "Cancel"}
            </button>
          </div>
        )}

        {/* Seasonal flowers */}
        <section className="rounded-3xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
          <h2 className="text-sm font-black text-foreground">{t("seasonFlowers")}</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t("seasonFlowersHint")}</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {FLOWERS.map((f) => {
              const unlocked = state.flowers.includes(f.id);
              const active = selected === f.id;
              return (
                <button
                  key={f.id}
                  disabled={!unlocked}
                  onClick={() => setSelected(active ? null : f.id)}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center transition-all ${
                    active
                      ? "border-primary bg-primary-soft/60 shadow-[var(--shadow-soft)]"
                      : unlocked
                        ? "border-border bg-background hover:bg-accent"
                        : "border-border bg-secondary/60 opacity-60"
                  }`}
                >
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full"
                    style={{ background: unlocked ? f.petal : "var(--color-muted)" }}
                  >
                    {unlocked
                      ? <Flower2 className="h-4 w-4" style={{ color: f.petalDeep }} />
                      : <Lock className="h-3.5 w-3.5 text-muted-foreground" />}
                  </span>
                  <span className="text-[11px] font-bold text-foreground">{lang === "ar" ? f.ar : f.en}</span>
                  {!unlocked && (
                    <span className="text-[9px] text-muted-foreground">
                      {lang === "ar" ? `المرحلة ${f.unlockStage}` : `Stage ${f.unlockStage}`}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {state.flowers.length === 0 ? (
            <p className="mt-3 rounded-2xl bg-secondary/60 p-3 text-center text-[11px] font-bold text-muted-foreground">{t("needStage")}</p>
          ) : (
            <div className="mt-3 flex gap-2">
              <button
                onClick={onAutoDecorate}
                className="flex-1 rounded-2xl bg-primary px-3 py-2.5 text-xs font-black text-primary-foreground transition hover:opacity-90"
              >
                <Sparkles className="h-4 w-4" /> {t("autoDecorate")}
              </button>
              <button
                onClick={onClearDecor}
                className="rounded-2xl border border-border bg-background px-3 py-2.5 text-xs font-bold text-foreground transition hover:bg-accent"
              >
                {t("clearDecor")}
              </button>
            </div>
          )}
          {state.flowers.length > 0 && (
            <p className="mt-2 text-center text-[10px] text-muted-foreground">
              {placedCount > 0
                ? (lang === "ar" ? `${placedCount} من ${GARDEN_SLOTS.length} مكان مزروع` : `${placedCount}/${GARDEN_SLOTS.length} spots planted`)
                : (lang === "ar" ? "لا شيء مزروع بعد — اختر زهرة وابدأ الزرع" : "Nothing planted yet — pick a flower to start")}
            </p>
          )}
        </section>

        {/* History */}
        <section className="rounded-3xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2">
            <HistoryIcon className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-black text-foreground">{t("history")}</h2>
          </div>
          {history.length === 0 ? (
            <p className="mt-3 text-xs text-muted-foreground">{t("emptyHistory")}</p>
          ) : (
            <ol className="mt-3 space-y-2">
              {history.map((e) => {
                const v = eventView(e, lang);
                const Icon = v.icon;
                return (
                  <li key={e.id} className="flex items-center gap-3 rounded-2xl border border-border bg-background p-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="flex-1 text-xs font-bold text-foreground">{v.text}</span>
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
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-primary px-5 py-2.5 text-center text-xs font-bold text-primary-foreground shadow-lg animate-in fade-in">
          {notice}
        </div>
      )}
    </div>
  );
}
