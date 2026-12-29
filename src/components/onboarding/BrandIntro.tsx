import { useCallback, useEffect, useRef, useState } from "react";
import salatiLogo from "@/assets/salati-logo.png";
import { assetUrl } from "@/lib/api";

const INTRO_KEY = "salah:intro:v1";
const MAX_MS = 8000; // أقصى مدة للمقدمة
const FALLBACK_MS = 2000; // لو الفيديو مش موجود
const VIDEO_SRC = assetUrl("intro.mp4");

export function introAlreadySeen(): boolean {
  try {
    return localStorage.getItem(INTRO_KEY) === "1";
  } catch {
    return true;
  }
}

export function markIntroSeen() {
  try {
    localStorage.setItem(INTRO_KEY, "1");
  } catch {}
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);
  return reduced;
}

/**
 * مقدمة الهوية — فيديو من public/intro.mp4 (٨ ثوانٍ كحد أقصى).
 * - زرار «تخطي» ظاهر دايماً.
 * - بتشتغل مرة واحدة على الجهاز (flag في localStorage).
 * - لو الملف مش موجود أو المتصفح منع التشغيل: شاشة ساكنة (لوجو + اسم) لثانيتين.
 * - prefers-reduced-motion: مفيش فيديو خالص، الشاشة الساكنة بس.
 * - مش بتأخّر التحميل: التطبيق بيتركب تحتها، دي طبقة فوقه.
 */
export function BrandIntro({ lang, onDone }: { lang: "ar" | "en"; onDone: () => void }) {
  const reduced = usePrefersReducedMotion();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [mode, setMode] = useState<"video" | "fallback">("video");
  const [leaving, setLeaving] = useState(false);
  const doneRef = useRef(false);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    markIntroSeen();
    setLeaving(true);
    // فِيد نص ثانية للخلفية العاجية قبل شاشة الترحيب، مهما كان لون آخر فريم في الفيديو
    window.setTimeout(onDone, 520);
  }, [onDone]);

  // لو محتاج fallback من الأول
  useEffect(() => {
    if (reduced) setMode("fallback");
  }, [reduced]);

  // محاولة تشغيل الفيديو + fallback لو الملف ناقص أو التشغيل اترفض
  useEffect(() => {
    if (reduced) return;
    const v = videoRef.current;
    if (!v) return;
    let settled = false;
    const fallback = () => {
      if (settled) return;
      settled = true;
      setMode("fallback");
    };
    const ok = () => {
      settled = true;
    };
    v.addEventListener("loadeddata", ok);
    v.addEventListener("error", fallback);
    v.addEventListener("stalled", fallback);
    const guard = window.setTimeout(() => {
      if (v.readyState < 2) fallback();
    }, 1600);
    v.play?.().catch(fallback);
    return () => {
      window.clearTimeout(guard);
      v.removeEventListener("loadeddata", ok);
      v.removeEventListener("error", fallback);
      v.removeEventListener("stalled", fallback);
    };
  }, [reduced, mode]);

  // سقف المدة: ٨ ثواني للفيديو، وثانيتين للساكن
  useEffect(() => {
    if (leaving) return;
    const t = window.setTimeout(finish, mode === "video" && !reduced ? MAX_MS : FALLBACK_MS);
    return () => window.clearTimeout(t);
  }, [finish, mode, reduced, leaving]);

  const appName = lang === "ar" ? "صلاتك" : "Salati";

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center overflow-hidden"
      style={{
        background: "radial-gradient(120% 80% at 50% 18%, #FFF9EC 0%, #FBF6EA 42%, #F3EEDF 100%)",
        paddingTop: "env(safe-area-inset-top, 0px)",
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
      }}
      role="dialog"
      aria-modal="true"
      aria-label={lang === "ar" ? "مقدمة التطبيق" : "App intro"}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      <button
        type="button"
        onClick={finish}
        className="absolute z-20 rounded-full border border-[#0E3B2E]/12 bg-white/75 px-4 py-2 text-xs font-bold text-[#4C6B5D] backdrop-blur-sm transition-colors hover:bg-white"
        style={{ top: "calc(env(safe-area-inset-top, 0px) + 14px)", insetInlineEnd: "16px" }}
      >
        {lang === "ar" ? "تخطي" : "Skip"}
      </button>

      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-[1] transition-opacity duration-500 ease-out ${leaving ? "opacity-100" : "opacity-0"}`}
        style={{ background: "#FDF7E7" }}
      />

      {mode === "video" && !reduced ? (
        <video
          ref={videoRef}
          src={VIDEO_SRC}
          className="h-full w-full object-cover"
          autoPlay
          muted
          playsInline
          preload="auto"
          onEnded={finish}
          aria-hidden="true"
        />
      ) : (
        <div className="flex flex-col items-center px-6 text-center">
          <div
            className="absolute left-1/2 top-1/2 -z-10 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ background: "radial-gradient(circle, rgba(201,164,77,.28) 0%, rgba(201,164,77,.08) 45%, rgba(201,164,77,0) 70%)" }}
          />
          <img
            src={salatiLogo}
            alt={appName}
            width={220}
            height={220}
            className="h-[200px] w-[200px] object-contain"
          />
          <div
            className="mt-2 h-[2px] w-16 rounded-full"
            style={{ background: "linear-gradient(90deg, rgba(201,164,77,0) 0%, #C9A44D 50%, rgba(201,164,77,0) 100%)" }}
          />
        </div>
      )}
    </div>
  );
}
