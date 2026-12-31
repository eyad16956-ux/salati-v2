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
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const startRef = useRef<{ x: number; y: number; id: number; t: number } | null>(null);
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

  /* ---- الكيبورد ---- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        prev();
      } else if (e.key === "Escape") {
        navigate({ to: "/rihlat" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, navigate]);

  /* ---- عجلة الماوس ---- */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (resumeOpen) return;
      if ((e.target as HTMLElement)?.closest?.("[data-scroll]")) return;
      const now = Date.now();
      if (now < wheelLock.current || Math.abs(e.deltaY) < 24) return;
      wheelLock.current = now + 620;
      if (e.deltaY > 0) next();
      else prev();
    };
    el.addEventListener("wheel", onWheel, { passive: true });
    return () => el.removeEventListener("wheel", onWheel);
  }, [next, prev, resumeOpen]);

  /* ---- السحب باللمس ---- */
  const onPointerDown = (e: React.PointerEvent) => {
    if (resumeOpen) return;
    const t = e.target as HTMLElement;
    if (t.closest("button, a, [data-scroll]")) return;
    startRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId, t: Date.now() };
    setDragging(true);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const s = startRef.current;
    if (!s || s.id !== e.pointerId) return;
    const dy = e.clientY - s.y;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > Math.abs(dy) * 1.6) return;
    const atEdge = (dy < 0 && index >= last) || (dy > 0 && index <= 0);
    setDrag(atEdge ? dy * 0.2 : dy * 0.72);
  };
  const endDrag = (e: React.PointerEvent) => {
    const s = startRef.current;
    startRef.current = null;
    setDragging(false);
    setDrag(0);
    if (!s) return;
    const dy = e.clientY - s.y;
    const dt = Math.max(1, Date.now() - s.t);
    const fling = Math.abs(dy) / dt > 0.5 && Math.abs(dy) > 26;
    const pass = Math.abs(dy) > 64;
    if (dy < 0 && (pass || fling)) next();
    else if (dy > 0 && (pass || fling)) prev();
  };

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

      <div
        ref={stageRef}
        className={`rh-stage${dragging ? " is-dragging" : ""}`}
        style={{ transform: drag ? `translate3d(0, ${drag}px, 0)` : undefined }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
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

      <footer className="rh-nav">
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
