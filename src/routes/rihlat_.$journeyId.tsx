import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ChevronDown, ChevronUp, Waves, X, Zap } from "lucide-react";
import { flattenScenes, getJourney, readingMinutes, type FlatScene } from "@/lib/rihlat";
import {
  clearProgress, completeJourney, getMotionPreference, getProgress, prefersReducedMotion,
  saveProgress, setMotionPreference,
} from "@/lib/rihlat/progress";
import { SceneView } from "@/components/rihlat/SceneView";

export const Route = createFileRoute("/rihlat_/$journeyId")({
  head: () => ({ meta: [{ title: "رحلات — صلاتك" }] }),
  component: JourneyReader,
});

function arabicIndex(n: number) {
  return String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}

function JourneyReader() {
  const { journeyId } = Route.useParams();
  const navigate = useNavigate();
  const journey = getJourney(journeyId);
  const flat: FlatScene[] = useMemo(() => (journey ? flattenScenes(journey) : []), [journey?.id]);
  const last = Math.max(0, flat.length - 1);

  const [index, setIndex] = useState(0);
  const [motion, setMotion] = useState(true);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [resumeAt, setResumeAt] = useState(0);
  const [more, setMore] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const wheelLock = useRef(0);

  /* ---- التقدم والمؤثرات بعد التحميل (SSR-safe) ---- */
  useEffect(() => {
    if (!journey) return;
    const pref = getMotionPreference();
    setMotion(pref === null ? !prefersReducedMotion() : pref);
    const saved = getProgress(journey.id);
    if (saved && saved.sceneIndex > 0 && saved.sceneIndex < flat.length) {
      setIndex(saved.sceneIndex);
      setResumeAt(saved.sceneIndex);
      setResumeOpen(true);
    }
  }, [journey?.id, flat.length]);

  const go = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(last, nextIndex));
      setIndex((prev) => (prev === clamped ? prev : clamped));
      setResumeOpen(false);
    },
    [last],
  );
  const next = useCallback(() => go(index + 1), [go, index]);
  const prev = useCallback(() => go(index - 1), [go, index]);

  /* ---- حفظ التقدم ---- */
  useEffect(() => {
    if (!journey || !flat.length) return;
    if (index >= last) completeJourney(journey.id, flat.length);
    else saveProgress(journey.id, { sceneIndex: index, chapter: flat[index].chapterOrder, total: flat.length });
  }, [index, journey?.id, flat.length, last]);

  /* ---- فيه كلام لسه تحت؟ (لمسة بصرية فوق شريط التنقل) ---- */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const pg = el.querySelector<HTMLElement>(".rh-scene.is-active .rh-page");
      if (!pg) return setMore(false);
      setMore(pg.scrollHeight - pg.clientHeight - pg.scrollTop > 8);
    };
    update();
    el.addEventListener("scroll", update, { capture: true, passive: true });
    const t = window.setTimeout(update, 400);
    return () => {
      el.removeEventListener("scroll", update, { capture: true });
      window.clearTimeout(t);
    };
  }, [index]);

  /* ---- الكيبورد: التنقل بين الصفحات، والسكرول الأول لو فيه باقي نص ---- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.querySelector<HTMLElement>(".rh-scene.is-active .rh-page");
      const room = el ? el.scrollHeight - el.clientHeight : 0;
      const atBottom = !el || el.scrollTop >= room - 6;
      const atTop = !el || el.scrollTop <= 6;
      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
        if (el && !atBottom) {
          e.preventDefault();
          el.scrollBy({ top: el.clientHeight * 0.72, behavior: "smooth" });
          return;
        }
        e.preventDefault();
        next();
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        if (el && !atTop) {
          e.preventDefault();
          el.scrollBy({ top: -el.clientHeight * 0.72, behavior: "smooth" });
          return;
        }
        e.preventDefault();
        prev();
      } else if (e.key === "Escape") {
        navigate({ to: "/rihlat" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, navigate]);

  /* ---- عجلة الماوس: بتسكرول النص، وبتقلّب بس عند آخر الصفحة ----
     المتصفح بيعمل السكرول قبل ما الحدث يوصل لـJS، فبنقارن موضع السكرول
     بالحدث اللي قبله: لو اتحرك يبقى ده سكرول، مش تقليب. */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let lastScrollAt = 0;
    let lastSt: number | null = null;
    const onScroll = () => {
      lastScrollAt = Date.now();
    };
    el.addEventListener("scroll", onScroll, { capture: true, passive: true });
    const onWheel = (e: WheelEvent) => {
      if (resumeOpen || Math.abs(e.deltaY) < 18) return;
      const now = Date.now();
      const page = (e.target as HTMLElement | null)?.closest?.(".rh-page") as HTMLElement | null;
      const st = page ? page.scrollTop : 0;
      const room = page ? page.scrollHeight - page.clientHeight : 0;
      // لو النص لسه بيتحرك، العجلة دي بتسكرول مش بتقلّب
      const still = lastSt !== null && Math.abs(st - lastSt) < 2;
      lastSt = st;
      if (now - lastScrollAt < 220 || !still) return;
      if (now < wheelLock.current) return;
      const atBottom = !page || st >= room - 4;
      const atTop = !page || st <= 4;
      if (e.deltaY > 0 && atBottom) {
        wheelLock.current = now + 700;
        next();
      } else if (e.deltaY < 0 && atTop) {
        wheelLock.current = now + 700;
        prev();
      }
    };
    el.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [next, prev, resumeOpen]);

  /* ---- السحب باللمس: بيسكرول النص، وبيقلّب بس لما مفيش باقي نص ----
     القراءة أهم من تقليب الصفحة. التقليب بيحصل عند رفع الإيد بس، وبشرط إن
     الإيد بدأت من آخر الصفحة (أو أولها) وإن النص ما اتحركش خالص. */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let y0 = 0;
    let yLast = 0;
    let top0 = 0;
    let page: HTMLElement | null = null;
    let armed = false;

    const onStart = (e: TouchEvent) => {
      if (resumeOpen || e.touches.length !== 1) {
        armed = false;
        return;
      }
      page = (e.target as HTMLElement | null)?.closest?.(".rh-page") as HTMLElement | null;
      y0 = yLast = e.touches[0].clientY;
      top0 = page ? page.scrollTop : 0;
      armed = true;
    };
    const onMove = (e: TouchEvent) => {
      if (!armed) return;
      yLast = e.touches[0].clientY;
    };
    const onEnd = () => {
      if (!armed) return;
      armed = false;
      const dy = yLast - y0;
      if (Math.abs(dy) < 76) return;
      const room = page ? page.scrollHeight - page.clientHeight : 0;
      // التقليب بشرط إن الإيد بدأت والنص خلص خلاص (أو من الأول خالص)
      const startedAtBottom = !page || top0 >= room - 4;
      const startedAtTop = !page || top0 <= 4;
      if (dy < 0 && startedAtBottom) next();
      else if (dy > 0 && startedAtTop) prev();
    };

    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: true });
    el.addEventListener("touchend", onEnd, { passive: true });
    el.addEventListener("touchcancel", onEnd, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, [next, prev, resumeOpen]);

  const toggleMotion = () => {
    const v = !motion;
    setMotion(v);
    setMotionPreference(v);
  };

  const restart = () => {
    if (!journey) return;
    clearProgress(journey.id);
    setIndex(0);
    setResumeOpen(false);
  };

  if (!journey || !flat.length) {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-background px-6 text-center" dir="rtl">
        <p className="text-lg font-black text-foreground">الرحلة دي مش موجودة.</p>
        <Link to="/rihlat" className="rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">
          كل الرحلات
        </Link>
      </main>
    );
  }

  const current = flat[index];
  const pct = Math.round(((index + 1) / flat.length) * 100);
  const chaptersDone = new Set(flat.slice(0, index + 1).map((f) => f.chapterOrder));

  return (
    <div className={`rh-reader rh-scope${motion ? "" : " no-motion"}`} dir="rtl">
      <div className="rh-progress" aria-hidden="true">
        <b style={{ width: `${pct}%` }} />
      </div>

      <header className="rh-top">
        <button type="button" className="rh-icon" onClick={() => navigate({ to: "/rihlat" })} aria-label="رجوع للرحلات">
          <ArrowRight className="h-5 w-5" />
        </button>
        <div className="rh-top-mid">
          <span className="rh-top-title">{current.chapterTitle}</span>
          <span className="rh-top-count">
            {arabicIndex(index + 1)} / {arabicIndex(flat.length)}
          </span>
        </div>
        <button
          type="button"
          className="rh-icon"
          onClick={toggleMotion}
          aria-pressed={motion}
          aria-label={motion ? "إيقاف المؤثرات" : "تشغيل المؤثرات"}
          title={motion ? "إيقاف المؤثرات" : "تشغيل المؤثرات"}
        >
          {motion ? <Waves className="h-5 w-5" /> : <Zap className="h-5 w-5" />}
        </button>
      </header>

      <div ref={stageRef} className="rh-stage">
        {flat.map((f) => (
          <SceneView
            key={f.scene.id}
            flat={f}
            journey={journey}
            offset={f.index - index}
            active={f.index === index}
            motion={motion}
            onRestart={restart}
          />
        ))}
      </div>

      <footer className={`rh-nav${more ? " has-more" : ""}`}>
        <button type="button" className="rh-nav-btn" onClick={prev} disabled={index <= 0} aria-label="المشهد السابق">
          <ChevronUp className="h-5 w-5" />
        </button>
        <div className="rh-dots" aria-hidden="true">
          {journey.chapters.map((c) => (
            <span key={c.id} className={`rh-dot${chaptersDone.has(c.order) ? " on" : ""}`} />
          ))}
        </div>
        <button type="button" className="rh-nav-btn" onClick={next} disabled={index >= last} aria-label="المشهد التالي">
          <ChevronDown className="h-5 w-5" />
        </button>
      </footer>

      {resumeOpen && (
        <div className="rh-sheet-wrap" role="dialog" aria-modal="true" aria-label="استكمال الرحلة">
          <div className="rh-sheet-bg" onClick={() => setResumeOpen(false)} />
          <div className="rh-sheet">
            <div className="rh-sheet-top">
              <span className="rh-sheet-t">كمّل من حيث وقفت</span>
              <button type="button" className="rh-icon" onClick={() => setResumeOpen(false)} aria-label="إغلاق">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="rh-sheet-p">
              وقفت عند المشهد {arabicIndex(resumeAt + 1)} من {arabicIndex(flat.length)} — {flat[resumeAt]?.chapterTitle}
            </p>
            <div className="rh-sheet-actions">
              <button type="button" className="rh-btn-primary" onClick={() => setResumeOpen(false)}>
                كمّل
              </button>
              <button type="button" className="rh-btn-ghost" onClick={() => { setResumeOpen(false); go(0); }}>
                من الأول
              </button>
            </div>
          </div>
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        {current.scene.title} — مشهد {arabicIndex(index + 1)} من {arabicIndex(flat.length)}
      </p>
    </div>
  );
}
