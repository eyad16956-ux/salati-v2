import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Check, Clock, Layers, Play, RotateCcw } from "lucide-react";
import { CATEGORIES, JOURNEYS, readingMinutes, sceneCount, type JourneyCategory } from "@/lib/rihlat";
import { getAllProgress, progressRatio, isCompleted, type JourneyProgress } from "@/lib/rihlat/progress";
import { JourneyCover } from "@/components/rihlat/JourneyCover";

export const Route = createFileRoute("/rihlat")({
  head: () => ({
    meta: [
      { title: "رحلات — صلاتك" },
      { name: "description", content: "رحلات: قصص إسلامية وتاريخية بتجربة قراءة سينمائية — مشاهد تتنقل بينها بالسحب، فصول، وتقدم محفوظ." },
      { property: "og:title", content: "رحلات — صلاتك" },
      { property: "og:description", content: "قصص إسلامية وتاريخية بتجربة قراءة سينمائية." },
    ],
  }),
  component: RihlatPage,
});

function arabicIndex(n: number) {
  return String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}

/**
 * عدد الفصول بالكلمة بدل الرقم: «٥» في خط رحلات بيتقري زي «ه» في الأحجام
 * الصغيرة، فبنكتبها بالكلمة عشان تبان واضحة.
 */
const WORDS = ["", "فصل واحد", "فصلين", "ثلاثة فصول", "أربعة فصول", "خمسة فصول", "ستة فصول", "سبعة فصول", "ثمانية فصول", "تسعة فصول", "عشرة فصول"];
function chaptersLabel(n: number) {
  return WORDS[n] ?? `${arabicIndex(n)} فصل`;
}

function RihlatPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<JourneyCategory | "all">("all");
  const [progress, setProgress] = useState<Record<string, JourneyProgress>>({});

  useEffect(() => {
    setProgress(getAllProgress());
  }, []);

  const list = JOURNEYS.filter((j) => filter === "all" || (j.category ?? "history") === filter);

  return (
    <main className="rh-scope h-[100dvh] overflow-y-auto bg-background pb-24" dir="rtl">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-background/85 px-4 py-3 backdrop-blur-xl">
        <button
          type="button"
          onClick={() => navigate({ to: "/" })}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-foreground"
          aria-label="رجوع"
        >
          <ArrowRight className="h-4 w-4" />
        </button>
        <div className="min-w-0">
          <p className="text-[11px] font-bold text-muted-foreground">صلاتك</p>
          <h1 className="text-base font-black text-foreground">رحلات</h1>
        </div>
      </header>

      <section className="px-4 pt-6">
        <p className="text-[11px] font-black tracking-wide text-gold">قصص · مشاهد · فصول</p>
        <h2 className="mt-2 text-[26px] font-black leading-tight text-foreground">
          مش صفحات بتقلبها.
          <br />
          عالم بتتنقل جواه.
        </h2>
        <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
          كل رحلة مقسمة فصول ومشاهد. اسحب لفوق عشان تكمل، وتقدمك بيتحفظ ويرجع لما ترجع تاني.
        </p>
      </section>

      <div className="rh-filters mt-5 flex gap-2 overflow-x-auto px-4 pb-1">
        <button type="button" onClick={() => setFilter("all")} className={`rh-chip${filter === "all" ? " is-on" : ""}`}>
          الكل
        </button>
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" onClick={() => setFilter(c.id)} className={`rh-chip${filter === c.id ? " is-on" : ""}`}>
            {c.label}
          </button>
        ))}
      </div>

      <section className="mt-5 space-y-6 px-4">
        {list.map((j) => {
          const p = progress[j.id] ?? null;
          const done = isCompleted(p);
          const ratio = progressRatio(p, sceneCount(j));
          const started = !!p && !done && ratio > 0;
          return (
            <Link
              key={j.id}
              to="/rihlat/$journeyId"
              params={{ journeyId: j.id }}
              className="rh-card-link block overflow-hidden rounded-[28px] border border-border bg-card shadow-[var(--shadow-card)]"
            >
              <div className="relative">
                <JourneyCover journey={j} />
                <div className="rh-card-shade" />
                <div className="rh-card-badges">
                  <span className="rh-badge-soft">{CATEGORIES.find((c) => c.id === (j.category ?? "history"))?.label}</span>
                  {j.version && <span className="rh-badge">مسودة {j.version}</span>}
                </div>
                {started && (
                  <div className="rh-card-progress" aria-hidden="true">
                    <b style={{ width: `${Math.round(ratio * 100)}%` }} />
                  </div>
                )}
              </div>

              <div className="p-4">
                <h3 className="text-[19px] font-black leading-snug text-foreground">{j.title}</h3>
                {j.subtitle && <p className="mt-0.5 text-[12px] font-bold text-gold">{j.subtitle}</p>}
                <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">{j.summary}</p>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] font-bold text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    {chaptersLabel(j.chapters.length)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    {arabicIndex(sceneCount(j))} مشهد
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    حوالي {arabicIndex(readingMinutes(j))} دقيقة
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <span className={`rh-status${done ? " is-done" : started ? " is-progress" : ""}`}>
                    {done ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" /> اكتملت
                      </>
                    ) : started ? (
                      <>أكمل · {Math.round(ratio * 100)}٪</>
                    ) : (
                      <>لسه ما بدأتش</>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12.5px] font-black text-primary-foreground">
                    {done ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> أعدها
                      </>
                    ) : started ? (
                      <>كمّل</>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" /> ابدأ
                      </>
                    )}
                  </span>
                </div>
              </div>
            </Link>
          );
        })}

        {list.length === 0 && (
          <div className="rounded-[24px] border border-dashed border-border bg-card/60 p-8 text-center">
            <p className="text-sm font-black text-foreground">مفيش رحلات في التصنيف ده لسه</p>
            <p className="mt-1 text-[12px] text-muted-foreground">جرّب تصنيف تاني.</p>
          </div>
        )}
      </section>

      <p className="mx-4 mt-8 rounded-2xl border border-border bg-muted/50 p-4 text-[11.5px] leading-relaxed text-muted-foreground">
        محتوى تجريبي — نسخة أولى للمراجعة.
      </p>
    </main>
  );
}
