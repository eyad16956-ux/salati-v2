import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bookmark, BookOpen, Check, CheckCircle2, ChevronLeft, ChevronRight, Headphones, Loader2, Pause, Play, Settings, X, ZoomIn, ZoomOut, Maximize2, Minimize2 } from "lucide-react";
import { assetUrl } from "@/lib/api";
import { getSavedLocation, getSettings, setSettings } from "@/lib/storage";
import {
  TOTAL_PAGES, daysToKhatma, getWird, khatmaPct, markWirdDone, notePage, noteTurn,
  pagesLeftToday, setWirdPerDay, setWirdReminder, stopWird, todayPct, wirdDoneToday,
  type WirdState,
} from "@/lib/wird";
import {
  getExistingPushSubscription, loadPrayerPrefs, subscribeToPush, updateWirdReminder,
} from "@/lib/push";
import { notificationPermission } from "@/lib/notify";
import {
  ayahCum, globalOf, pageOfAyah, readAudioMark, useMushafAudio, type AudioMark,
} from "@/lib/mushaf-audio";
import salatiLogo from "@/assets/salati-logo.png";

export const Route = createFileRoute("/mushaf")({
  head: () => ({
    meta: [
      { title: "المصحف — صلاتك" },
      { name: "description", content: "المصحف كامل بالرسم العثماني، ٦٠٤ صفحات زي الورق، يشتغل من غير نت." },
    ],
  }),
  component: MushafPage,
});

/* ------------------------------------------------------------------ */
/*  الأنواع + أدوات                                                     */
/* ------------------------------------------------------------------ */

type Slot = { h?: string; b?: number; t?: string };
type PageData = { n: number; juz: number; first: [number, number]; lines: Slot[] };
type Surah = { n: number; name: string; ayahs: number; page: number; type: string };
type Quran = { bismillah: string; surahs: Surah[]; pages: PageData[] };

const FONT_URL = assetUrl("fonts/amiri-quran.woff2");
const FONT_URL2 = assetUrl("fonts/uthmanic-hafs.woff2");
const DATA_URL = assetUrl("quran-pages.json");
const MANIFEST_URL = assetUrl("mushaf-pages/manifest.json");
const pageImg = (n: number) => assetUrl(`mushaf-pages/${String(n).padStart(3, "0")}.webp`);
const MARK_KEY = "salati.mushaf.mark";

const toAr = (n: number | string) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);

type Mark = { page: number; surah: number; ayah: number };

function readMark(): Mark | null {
  try {
    const m = JSON.parse(localStorage.getItem(MARK_KEY) || "null");
    return m && typeof m.page === "number" ? m : null;
  } catch {
    return null;
  }
}

/* صورة صفحة واحدة بحالة تحميل مستقلة (الصفحة ممكن تبقى صفحتين في السبريد) */
/** الصفحات اللي اتحمّلت خلاص في الجلسة دي — عشان الصورة ماتفضلش شفافة لو الكومبوننت اتعاد بناؤه */
const loadedPages = new Set<number>();

function PageImg({
  n,
  turnDir,
  imgRef,
  onReady,
}: {
  n: number;
  turnDir: string;
  imgRef?: React.RefObject<HTMLImageElement | null>;
  onReady: () => void;
}) {
  const [ok, setOk] = useState(() => loadedPages.has(n));
  useEffect(() => {
    const el = imgRef?.current;
    // لو الصفحة اتحمّلت قبل كده أو الصورة خلصت تحميل قبل ما المستمع يتعلق (كاش)،
    // مفيش load هيرن تاني — فنتأكد هنا.
    if (loadedPages.has(n) || (el && el.complete && el.naturalWidth > 0)) {
      loadedPages.add(n);
      setOk(true);
      onReady();
    } else {
      setOk(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  return (
    <>
      <img
        key={n}
        ref={imgRef}
        className={`mp-page-img mp-in-${turnDir}`}
        style={{ opacity: ok ? 1 : 0 }}
        src={pageImg(n)}
        alt={`صفحة ${toAr(n)} من المصحف`}
        draggable={false}
        onLoad={() => {
          loadedPages.add(n);
          setOk(true);
          onReady();
        }}
        onError={() => setOk(false)}
      />
      {!ok && <div className="mp-img-wait">بتفتح الصفحة…</div>}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  الصفحة                                                             */
/* ------------------------------------------------------------------ */

function MushafPage() {
  const [quran, setQuran] = useState<Quran | null>(null);
  const [manifest, setManifest] = useState<Record<number, { surah: string; juz: number }> | null>(null);
  const [imgOk, setImgOk] = useState(false);
  const [sheetBox, setSheetBox] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  /* ===== وضع القراءة (v18): الصفحة على الشاشة كلها، والأدوات طبقة بتظهر بالدوس ===== */
  const [tools, setTools] = useState(false);        // أدوات وضع القراءة ظاهرة؟
  const [reading, setReading] = useState(false);    // وضع القراءة الكبير (اختياري بزر)
  const [spread, setSpread] = useState(false);      // صفحتين جنب بعض
  const readingRef = useRef(false);
  const spreadRef = useRef(false);
  readingRef.current = reading;
  spreadRef.current = spread;
  const navRef = useRef<HTMLDivElement | null>(null);

  /* ===== التكبير (v15) ===== */
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [maxZoom, setMaxZoom] = useState(1);
  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const baseRef = useRef({ w: 0, h: 0, fw: 0, fh: 0, max: 1 });
  const pinchRef = useRef<{ d: number; z: number; cx: number; cy: number; px: number; py: number } | null>(null);
  const dragRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const lastTapRef = useRef(0);
  const tapTimer = useRef<number | null>(null);
  const clickTimer = useRef<number | null>(null);
  const tapStartRef = useRef<{ x: number; y: number } | null>(null);
  const multiRef = useRef(false);
  zoomRef.current = zoom;
  panRef.current = pan;
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [dark, setDarkState] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [mark, setMark] = useState<Mark | null>(null);
  const [picked, setPicked] = useState<{ surah: number; ayah: number } | null>(null);
  const [restorable, setRestorable] = useState<Mark | null>(null);
  const pressTimer = useRef<number | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const quranRef = useRef<Quran | null>(null);
  const [savedFlash, setSavedFlash] = useState(false);

  /* ===== وردي (v20): ورد يومي + شريط تقدم + تنبيه ===== */
  const [wird, setWirdState] = useState<WirdState | null>(null);
  const [wirdOpen, setWirdOpen] = useState(false);
  const [wirdEdit, setWirdEdit] = useState(false);
  const [wirdPick, setWirdPick] = useState("");
  const [reminderMsg, setReminderMsg] = useState<string | null>(null);
  const [wirdFlash, setWirdFlash] = useState(false);
  const wirdRef = useRef<WirdState | null>(null);
  wirdRef.current = wird;
  const pageRef = useRef(1);

  /* ===== اسمع المصحف (v28): تلاوة الصفحة آية آية ===== */
  const [listenOpen, setListenOpen] = useState(false);
  const [listenPick, setListenPick] = useState("yasser");
  const [panelOpen, setPanelOpen] = useState(false);
  const [savedListen, setSavedListen] = useState<AudioMark | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  /* المصحف جوه التطبيق: بيتحمّل مرة واحدة وبيتخزن في الكاش للعمل بلا نت */
  useEffect(() => {
    let alive = true;
    fetch(DATA_URL)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: Quran) => {
        if (!alive) return;
        setQuran(d);
        quranRef.current = d;
        const wanted = Number(new URLSearchParams(window.location.search).get("page"));
        if (wanted >= 1 && wanted <= 604) {
          setPage(wanted);
          // الصفحة جت من الرابط: بنسجّلها كآخر صفحة عشان «ابدأ وردي» يبدأ منها
          setWirdState(notePage(wanted));
          return;
        }
        const saved = readMark();
        if (saved && saved.page >= 1 && saved.page <= 604) {
          setPage(saved.page);
          setRestorable(saved);
          setWirdState(notePage(saved.page));
        }
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  /* الإعدادات المحفوظة */
  useEffect(() => {
    try {
      const s = getSettings();
      setDarkState(!!s.dark);
      document.documentElement.classList.toggle("dark", !!s.dark);
    } catch {
      /* لا شيء */
    }
    setMark(readMark());
    setWirdState(getWird());
  }, []);

  /* اتجاه القلب: عشان الصفحة الجديدة تطلع من ناحية القلب */
  const lastPage = useRef(page);
  const turnDir = page >= lastPage.current ? "next" : "prev";
  useEffect(() => { lastPage.current = page; pageRef.current = page; }, [page]);

  const go = useCallback((next: number) => {
    setImgOk(false);
    let target = next;
    if (spreadRef.current && target % 2 === 0) target -= 1; // السبريد بيبدأ بصفحة فردية
    const from = pageRef.current;
    const n = Math.min(604, Math.max(1, target));
    setPage(n);
    if (n !== from) {
      try {
        const first = quranRef.current?.pages[n - 1]?.first;
        const data = { page: n, surah: first?.[0] ?? 0, ayah: first?.[1] ?? 0 };
        localStorage.setItem(MARK_KEY, JSON.stringify(data));
        setMark(data as Mark);
      } catch {
        /* لا شيء */
      }
      /* وردي: التقليب لقدّام بس هو اللي بيتحسب (خطوة أو خطوتين في السبريد) */
      const before = wirdRef.current ?? getWird();
      const step = n - from;
      if (step > 0 && step <= 2) noteTurn(step);
      const after = notePage(n);
      setWirdState(after);
      if (!wirdDoneToday(before) && wirdDoneToday(after)) {
        setWirdFlash(true);
        window.setTimeout(() => setWirdFlash(false), 2200);
      }
    }
    setPicked(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    pinchRef.current = null;
    dragRef.current = null;
    /* لو بيسمع وقلّب بإيده: التلاوة تروح مع الصفحة الجديدة */
    if (n !== from) audioApi.current?.followPage(n);
  }, []);

  /* تقليب الصوت: بيغيّر الصفحة وبيسجّل الوقفة، من غير ما يحسبها في الورد
     (السماع مش قراءة — الورد بيفضل بالتقليب بالإيد). */
  const goAudio = useCallback((next: number) => {
    const n = Math.min(604, Math.max(1, Math.round(next)));
    setPage(n);
    pageRef.current = n;
    try {
      const first = quranRef.current?.pages[n - 1]?.first;
      const data = { page: n, surah: first?.[0] ?? 0, ayah: first?.[1] ?? 0 };
      localStorage.setItem(MARK_KEY, JSON.stringify(data));
      setMark(data as Mark);
    } catch {
      /* لا شيء */
    }
    setWirdState(notePage(n));
  }, []);

  const audio = useMushafAudio({ quran, page, onPage: goAudio });
  const audioApi = useRef<ReturnType<typeof useMushafAudio> | null>(null);
  audioApi.current = audio;

  /* الوقفة اللي وقف عندها في السماع (لو فيه) */
  useEffect(() => {
    setSavedListen(readAudioMark());
  }, []);

  const cum = quran ? ayahCum(quran.surahs) : [];
  const audioPage = audio.state.active && quran ? pageOfAyah(cum, quran.pages, audio.state.g) : page;
  const audioAyahs = quran && audio.state.active ? audio.pageAyahs(audioPage) : [];
  const recName = (id: string) => audio.reciters.find((r) => r.id === id)?.name ?? "";
  const audioText = audio.state.bismillah
    ? (quran?.bismillah ?? "")
    : (audioAyahs.find((a) => a.g === audio.state.g)?.text ?? "");

  /* الآية اللي بتتقرا بتفضل في وسط ورقة الآيات */
  useEffect(() => {
    if (!panelOpen) return;
    const el = panelRef.current?.querySelector<HTMLElement>(".mp-audio-line.is-on");
    if (el) el.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [panelOpen, audio.state.g]);

  const openListen = () => {
    setSavedListen(readAudioMark());
    setListenPick(savedListen?.rec ?? "yasser");
    setListenOpen(true);
    void audio.loadTimings();
  };

  const startListen = (recId: string, g?: number) => {
    setListenOpen(false);
    setPanelOpen(true);
    if (g != null) void audio.playGlobal(g, recId);
    else audio.startFrom(page, recId);
  };

  /* وضع القراءة: الشكل العادي هو الافتراضي، والزرار بيدخّله ويخرجه.
     الأساس CSS (الشاشة كلها والأدوات طبقة)، وطلب Fullscreen من المتصفح تحسين لو مدعوم. */
  const enterReading = () => {
    setReading(true);
    setTools(false);
    try {
      const el = document.documentElement as HTMLElement & { requestFullscreen?: () => Promise<void> };
      if (el.requestFullscreen) void el.requestFullscreen().catch(() => {});
    } catch {
      /* iOS Safari: بنكمل بالـCSS */
    }
  };

  const exitReading = () => {
    setReading(false);
    setTools(false);
    try {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    } catch {
      /* iOS: مفيش API */
    }
  };

  /* لو المستخدم خرج من ملء الشاشة بتاع المتصفح (Esc) نرجّع الأدوات */
  useEffect(() => {
    const onFsChange = () => {
      /* لو المتصفح خرج من ملء الشاشة (Esc) نرجع للشكل العادي */
      if (!document.fullscreenElement) setReading(false);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleDark = () => {
    const next = !dark;
    setDarkState(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      setSettings({ ...getSettings(), dark: next });
    } catch {
      /* لا شيء */
    }
  };


  /* السحب بين الصفحات + الأسهم */
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length > 1) {
      multiRef.current = true;
      touch.current = null;
      return;
    }
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const multi = multiRef.current;
    multiRef.current = false;
    const s = touch.current;
    touch.current = null;
    if (multi || zoomRef.current > 1) return;
    if (!s) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (Math.abs(dx) < 55 || Math.abs(dy) > Math.abs(dx)) return;
    /* v15: القلب لشمال — السحب لشمال = الصفحة اللي بعدها */
    const step = spreadRef.current ? 2 : 1;
    go(dx < 0 ? page + step : page - step);
  };

  /* ===== التكبير: pinch + دبل تاب + ctrl+scroll + أزرار ===== */
  const measure = useCallback(() => {
    const im = imgRef.current;
    const fr = frameRef.current;
    if (!im || !fr) return;
    const w = im.offsetWidth;
    const h = im.offsetHeight;
    const fw = fr.clientWidth;
    const fh = fr.clientHeight;
    if (!w || !h || !fw || !fh) return;
    const vw = window.innerWidth;
    const deviceCap = vw < 640 ? 3 : vw < 1024 ? 2 : 1.5;
    const nativeCap = im.naturalWidth ? im.naturalWidth / w : deviceCap;
    const max = Math.max(1, Math.min(deviceCap, nativeCap));
    baseRef.current = { w, h, fw, fh, max };
    setMaxZoom(Number(max.toFixed(2)));
  }, []);

  const clampPan = (x: number, y: number, z: number) => {
    const b = baseRef.current;
    const mx = Math.max(0, (b.w * z - b.fw) / 2);
    const my = Math.max(0, (b.h * z - b.fh) / 2);
    return { x: Math.min(mx, Math.max(-mx, x)), y: Math.min(my, Math.max(-my, y)) };
  };

  const applyZoom = useCallback((z: number) => {
    const max = baseRef.current.max || 1;
    const nz = Math.min(max, Math.max(1, Number(z.toFixed(3))));
    setZoom(nz);
    setPan((p) => (nz <= 1.001 ? { x: 0, y: 0 } : clampPan(p.x, p.y, nz)));
  }, []);

  const resetZoom = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const toggleZoom = useCallback(() => {
    const max = baseRef.current.max || 1;
    if (zoomRef.current > 1.001) resetZoom();
    else applyZoom(Math.min(2, max));
  }, [applyZoom, resetZoom]);

  useEffect(() => {
    measure();
  }, [measure, sheetBox, page, imgOk]);

  useEffect(() => {
    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [measure]);

  useEffect(() => {
    if (zoom > maxZoom + 0.001) resetZoom();
  }, [maxZoom, zoom, resetZoom]);

  /* ctrl + scroll على الكومبيوتر (لازم listener غير passive عشان نمنع زوم المتصفح) */
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      applyZoom(zoomRef.current * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [applyZoom]);

  const onFrameTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      multiRef.current = true;
      dragRef.current = null;
      const a = e.touches[0];
      const b = e.touches[1];
      const fr = frameRef.current?.getBoundingClientRect();
      if (!fr) return;
      pinchRef.current = {
        d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1,
        z: zoomRef.current,
        cx: (a.clientX + b.clientX) / 2 - (fr.left + fr.width / 2),
        cy: (a.clientY + b.clientY) / 2 - (fr.top + fr.height / 2),
        px: panRef.current.x,
        py: panRef.current.y,
      };
    } else if (e.touches.length === 1) {
      const t = e.touches[0];
      tapStartRef.current = { x: t.clientX, y: t.clientY };
      if (zoomRef.current > 1) {
        dragRef.current = { x: t.clientX, y: t.clientY, px: panRef.current.x, py: panRef.current.y };
      }
    }
  };

  const onFrameTouchMove = (e: React.TouchEvent) => {
    const p = pinchRef.current;
    if (p && e.touches.length === 2) {
      const a = e.touches[0];
      const b = e.touches[1];
      const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      const max = baseRef.current.max || 1;
      const nz = Math.min(max, Math.max(1, p.z * (d / p.d)));
      const k = nz / p.z;
      const nx = p.cx - (p.cx - p.px) * k;
      const ny = p.cy - (p.cy - p.py) * k;
      setZoom(Number(nz.toFixed(3)));
      setPan(clampPan(nx, ny, nz));
      return;
    }
    const g = dragRef.current;
    if (g && e.touches.length === 1 && zoomRef.current > 1) {
      const t = e.touches[0];
      setPan(clampPan(g.px + (t.clientX - g.x), g.py + (t.clientY - g.y), zoomRef.current));
    }
  };

  const onFrameTouchEnd = (e: React.TouchEvent) => {
    if (pinchRef.current) {
      pinchRef.current = null;
      return;
    }
    if (dragRef.current) {
      dragRef.current = null;
      return;
    }
    if (e.changedTouches.length === 1 && e.touches.length === 0) {
      const st = tapStartRef.current;
      tapStartRef.current = null;
      const ct = e.changedTouches[0];
      /* مش دبل تاب لو الصباع اتحرك (كان سحب صفحة) */
      if (st && Math.hypot(ct.clientX - st.x, ct.clientY - st.y) > 12) return;
      const now = Date.now();
      if (now - lastTapRef.current < 300) {
        lastTapRef.current = 0;
        if (tapTimer.current) { window.clearTimeout(tapTimer.current); tapTimer.current = null; }
        toggleZoom();
      } else {
        lastTapRef.current = now;
        if (tapTimer.current) window.clearTimeout(tapTimer.current);
        tapTimer.current = window.setTimeout(() => {
          tapTimer.current = null;
          setTools((v) => !v);
        }, 280);
      }
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const step = spreadRef.current ? 2 : 1;
      if (e.key === "ArrowLeft") go(page + step);
      if (e.key === "ArrowRight") go(page - step);
      if (e.key === "Escape") {
        if (readingRef.current) exitReading();
        else setTools(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, page]);

  /* سبريد صفحتين: landscape وواسع كفاية (تابلت/ديسكتوب) — الموبايل بالعرض صفحة واحدة */
  useEffect(() => {
    const calc = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setSpread(w >= 900 && h >= 600 && w > h);
    };
    calc();
    window.addEventListener("resize", calc);
    window.addEventListener("orientationchange", calc);
    return () => {
      window.removeEventListener("resize", calc);
      window.removeEventListener("orientationchange", calc);
    };
  }, []);

  /* الورقة بمقاس الصفحة نفسها (١٠٨٠:١٧٤٧) — تكبر لحد أطول ارتفاع متاح */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const RATIO = 1080 / 1747;
    const fit = () => {
      const cs = window.getComputedStyle(el);
      const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      // ارتفاع الشريط + التنقل بس. ورقة الآيات بتطفو فوق الصفحة ومش بتاكل مساحتها.
      const sheetEl = navRef.current?.querySelector(".mp-audio-sheet") as HTMLElement | null;
      const sheetH = sheetEl?.offsetHeight ?? 0;
      const navH = readingRef.current ? 0 : Math.max(0, (navRef.current?.offsetHeight ?? 0) - sheetH);
      const availH = el.clientHeight - padY - navH;
      const availW = el.clientWidth - padX;
      if (availH <= 0 || availW <= 0) return;
      const GAP = readingRef.current ? 0 : 14;
      let h = availH;
      let w = h * RATIO;
      if (spreadRef.current) {
        if (w * 2 + GAP > availW) {
          w = (availW - GAP) / 2;
          h = w / RATIO;
        }
      } else if (w > availW) {
        w = availW;
        h = w / RATIO;
      }
      setSheetBox({ w: Math.floor(w), h: Math.floor(h) });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    const raf = window.requestAnimationFrame(fit);
    const t = window.setTimeout(fit, 350);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t);
      window.removeEventListener("resize", fit);
    };
  }, [spread, reading, panelOpen, audio.state.active]);

  /* الصفحات اللي حوالينا بتتحمّل مقدّمًا عشان التقليب يبقى سلس */
  useEffect(() => {
    const near = [page + 1, page + 2, page - 1];
    const imgs: HTMLImageElement[] = [];
    for (const n of near) {
      if (n < 1 || n > 604) continue;
      const im = new Image();
      im.decoding = "async";
      im.src = pageImg(n);
      imgs.push(im);
    }
    return () => {
      imgs.forEach((im) => {
        im.src = "";
      });
    };
  }, [page]);

  /* manifest الصور (رقم الصفحة + السورة + الجزء) — لو موجود بنقرأ منه */
  useEffect(() => {
    let alive = true;
    fetch(MANIFEST_URL)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("no manifest"))))
      .then((d: unknown) => {
        if (!alive) return;
        const rows: { page?: number; n?: number; surah?: string | number; surah_name?: string; surah_name_ar?: string; juz?: number; juz_number?: number }[] =
          Array.isArray(d) ? d : ((d as { pages?: typeof rows }).pages ?? []);
        const map: Record<number, { surah: string; juz: number }> = {};
        for (const r of rows) {
          const n = Number(r.page ?? r.n);
          if (!n) continue;
          const raw = r.surah_name_ar ?? r.surah_name ?? r.surah;
          const name = typeof raw === "string" && raw.trim() && !/^[0-9٠-٩]+$/.test(raw.trim()) ? raw.trim() : "";
          map[n] = { surah: name, juz: Number(r.juz ?? r.juz_number ?? 0) };
        }
        setManifest(map);
      })
      .catch(() => {
        /* مفيش manifest — بنستخدم بيانات الصفحات القديمة */
      });
    return () => {
      alive = false;
    };
  }, []);

  const current = quran?.pages[page - 1];
  const surahs = quran?.surahs ?? [];



  const startPress = () => {
    if (pressTimer.current) window.clearTimeout(pressTimer.current);
    pressTimer.current = window.setTimeout(() => {
      const f = current?.first;
      if (!f) return;
      setPicked({ surah: f[0], ayah: f[1] });
      if (navigator.vibrate) navigator.vibrate(12);
    }, 480);
  };
  const endPress = () => {
    if (pressTimer.current) {
      window.clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  };

  const savePick = () => {
    if (!picked) return;
    const data = { page, surah: picked.surah, ayah: picked.ayah };
    try {
      localStorage.setItem(MARK_KEY, JSON.stringify(data));
    } catch {
      /* لا شيء */
    }
    setMark(data);
    setPicked(null);
  };

  const nameOf = (n: number) => surahs.find((s) => s.n === n)?.name ?? "";

  const markHere = () => {
    const first = current?.first;
    const data = { page, surah: first?.[0] ?? 0, ayah: first?.[1] ?? 0 };
    try {
      localStorage.setItem(MARK_KEY, JSON.stringify(data));
    } catch {
      /* لا شيء */
    }
    setMark(data);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1600);
  };

  /* ===== وردي: الإعدادات والتنبيه ===== */
  const startWird = (n: number) => {
    const w = setWirdPerDay(n, pageRef.current || page);
    setWirdState(w);
    setWirdEdit(false);
    setWirdOpen(false);
    go(w.start);
  };

  const openWird = () => {
    const w = wird ?? getWird();
    setWirdPick(w.perDay ? String(w.perDay) : "");
    setWirdEdit(!w.perDay);
    setReminderMsg(null);
    setWirdOpen(true);
  };

  const applyReminder = async (on: boolean, at: string | null) => {
    const w = setWirdReminder(on, at);
    setWirdState(w);
    if (!on) {
      setReminderMsg("التنبيه اتقفل.");
      void updateWirdReminder({ enabled: false, time: null });
      return;
    }
    try {
      const existing = await getExistingPushSubscription();
      if (existing) {
        const ok = await updateWirdReminder({ enabled: true, time: w.remindAt });
        setReminderMsg(ok ? "التنبيه متظبط — هيوصلك والتطبيق مقفول." : "التنبيه محفوظ على الجهاز، وهيوصل وانت فاتح التطبيق.");
        return;
      }
      const loc = getSavedLocation() ?? { lat: 30.0444, lon: 31.2357 };
      const st = getSettings();
      const r = await subscribeToPush({
        latitude: loc.lat,
        longitude: loc.lon,
        calcMethod: st.method,
        reminderMinutes: st.reminderMinutes,
        athanEnabled: st.athanSound,
        language: st.lang,
        prayers: loadPrayerPrefs(),
        wird: { enabled: true, time: w.remindAt },
      });
      if (r.ok) setReminderMsg("التنبيه متظبط — هيوصلك والتطبيق مقفول.");
      else if (notificationPermission() === "denied") setReminderMsg("الإشعارات مقفولة من إعدادات المتصفح — فعّلها عشان التنبيه يوصلك.");
      else setReminderMsg("التنبيه محفوظ على الجهاز، وهيوصل وانت فاتح التطبيق.");
    } catch {
      setReminderMsg("التنبيه محفوظ على الجهاز.");
    }
  };

  const meta = manifest?.[page];
  const surahHere = meta?.surah || (current ? nameOf(current.first[0]) : "");
  const juzHere = meta?.juz || current?.juz || 1;

  const rightPage = spread ? (page % 2 === 0 ? Math.max(1, page - 1) : page) : page;
  const leftPage = spread && rightPage + 1 <= 604 ? rightPage + 1 : null;

  const zoomStyle =
    zoom === 1 && pan.x === 0 && pan.y === 0
      ? undefined
      : { transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`, willChange: "transform" as const };

  const pageLabel = spread && leftPage != null ? `${toAr(rightPage)}–${toAr(leftPage)}` : toAr(page);

  /* دوسة على الصفحة في وضع القراءة (ماوس): تفتح/تقفل الأدوات — الدبل تاب بيكبّر وبيكنسل التبديل */
  const onSheetClick = () => {
    if (tapTimer.current) return; /* لمس: onFrameTouchEnd بيتصرف */
    if (clickTimer.current) {
      window.clearTimeout(clickTimer.current);
      clickTimer.current = null;
      return;
    }
    clickTimer.current = window.setTimeout(() => {
      clickTimer.current = null;
      setTools((v) => !v);
    }, 260);
  };

  /* الورقة الافتراضية — إطار إياد زي v17 */
  const sheetFor = (n: number, primary: boolean) => (
    <article key={n} className="mp-sheet" style={sheetBox.w ? { width: sheetBox.w, height: sheetBox.h } : undefined}>
      <div className="mp-sheet-inner">
        <i className="mp-corner mp-c1" aria-hidden="true" />
        <i className="mp-corner mp-c2" aria-hidden="true" />
        <i className="mp-corner mp-c3" aria-hidden="true" />
        <i className="mp-corner mp-c4" aria-hidden="true" />
        <div
          className="mp-frame"
          ref={primary ? frameRef : undefined}
          onPointerDown={() => { if (zoomRef.current <= 1) startPress(); }}
          onPointerUp={endPress}
          onPointerLeave={endPress}
          onPointerCancel={endPress}
          onContextMenu={(e) => e.preventDefault()}
          onTouchStart={onFrameTouchStart}
          onTouchMove={onFrameTouchMove}
          onTouchEnd={onFrameTouchEnd}
          onDoubleClick={toggleZoom}
        >
          <div className="mp-zoom" style={zoomStyle}>
            <PageImg
              n={n}
              turnDir={turnDir}
              imgRef={primary ? imgRef : undefined}
              onReady={() => { setImgOk(true); measure(); }}
            />
          </div>
        </div>
      </div>
    </article>
  );

  /* ورقة وضع القراءة — من غير إطار ولا هوامش */
  const rSheetFor = (n: number, primary: boolean) => (
    <article key={n} className="mp-rsheet" style={sheetBox.w ? { width: sheetBox.w, height: sheetBox.h } : undefined}>
      <div
        className="mp-rzoom"
        ref={primary ? frameRef : undefined}
        style={zoomStyle}
        onPointerDown={() => { if (zoomRef.current <= 1) startPress(); }}
        onPointerUp={endPress}
        onPointerLeave={endPress}
        onPointerCancel={endPress}
        onContextMenu={(e) => e.preventDefault()}
        onTouchStart={onFrameTouchStart}
        onTouchMove={onFrameTouchMove}
        onTouchEnd={onFrameTouchEnd}
        onClick={onSheetClick}
        onDoubleClick={toggleZoom}
      >
        <PageImg
          n={n}
          turnDir={turnDir}
          imgRef={primary ? imgRef : undefined}
          onReady={() => { setImgOk(true); measure(); }}
        />
      </div>
    </article>
  );


  /* ===== واجهة السماع ===== */
  const playerBar = () => {
    const st = audio.state;
    const surahName = quran?.surahs[st.surah - 1]?.name ?? "";
    return (
      <div className="mp-audio" role="group" aria-label="اسمع المصحف">
        <div className="mp-audio-row">
          <button
            className="mp-audio-play"
            onClick={() => void audio.toggle()}
            disabled={st.missing != null}
            aria-label={st.playing ? "وقف التلاوة" : "شغّل التلاوة"}
          >
            {st.buffering ? (
              <Loader2 className="h-4 w-4 mp-spin" />
            ) : st.playing ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4" />
            )}
          </button>
          <div className="mp-audio-meta">
            <b>{surahName ? `سورة ${surahName}` : "التلاوة"}</b>
            <span>{st.bismillah ? "البسملة" : `آية ${toAr(st.ayah)}`} · {recName(st.reciterId)}</span>
          </div>
          <div className="mp-audio-nav">
            <button onClick={() => void audio.prev()} aria-label="الآية اللي قبلها">
              <ChevronRight className="h-4 w-4" />
            </button>
            <button onClick={() => void audio.next()} aria-label="الآية اللي بعدها">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button onClick={() => audio.stop()} aria-label="قفل السماع">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <button
          className={`mp-audio-now${panelOpen ? " is-open" : ""}`}
          onClick={() => setPanelOpen((v) => !v)}
          aria-label="آيات الصفحة"
        >
          {audioText || (st.buffering ? "بيحمّل…" : "…")}
        </button>
        {st.note && <div className="mp-audio-note">{st.note}</div>}
        {st.missing != null && (
          <div className="mp-audio-missing">
            <span>{recName(st.reciterId)} مالوش تلاوة لسورة {quran?.surahs[st.missing - 1]?.name}</span>
            <button onClick={() => audio.setReciter("yasser")}>كمّل مع ياسر الدوسري</button>
          </div>
        )}
      </div>
    );
  };

  const ayahPanel = () => (
    <div className="mp-audio-sheet">
      <div className="mp-audio-sheet-head">
        <span>{quran?.surahs[audio.state.surah - 1]?.name} · صفحة {toAr(audioPage)}</span>
        <button onClick={() => setPanelOpen(false)} aria-label="قفل">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="mp-audio-lines" ref={panelRef}>
        {audioAyahs.map((a) => (
          <button
            key={a.g}
            className={`mp-audio-line${a.g === audio.state.g ? " is-on" : ""}`}
            onClick={() => void audio.playGlobal(a.g)}
          >
            <span className="mp-audio-txt">{a.text}</span>
            <i className="mp-mark">{toAr(a.ayah)}</i>
          </button>
        ))}
      </div>
    </div>
  );

  const listenSheet = () => {
    const resumeG = savedListen && quran ? globalOf(cum, savedListen.surah, savedListen.ayah) : null;
    const busy = audio.loadingTimings || !audio.state.ready;
    return (
      <div className="mp-sheet-back" onClick={() => setListenOpen(false)}>
        <div className="mp-listen" onClick={(e) => e.stopPropagation()}>
          <div className="mp-sheet-head">
            <span>اسمع المصحف</span>
            <button onClick={() => setListenOpen(false)} aria-label="إغلاق">
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mp-hint">تلاوة الصفحة آية آية — الآية اللي بتتقرا بتتعلم، والصفحة بتتقلب لوحدها مع الصوت.</p>

          {savedListen && resumeG != null && (
            <button className="mp-listen-resume" onClick={() => startListen(savedListen.rec, resumeG)}>
              <Bookmark className="h-3.5 w-3.5" />
              كمّل من سورة {quran?.surahs[savedListen.surah - 1]?.name} — آية {toAr(savedListen.ayah)}
            </button>
          )}

          <div className="mp-listen-list">
            {audio.reciters.map((r) => (
              <button
                key={r.id}
                className={`mp-listen-row${listenPick === r.id ? " is-on" : ""}`}
                onClick={() => setListenPick(r.id)}
              >
                <span className="mp-listen-name">{r.name}</span>
                <span className="mp-listen-sub">
                  {r.missing.length ? `${toAr(114 - r.missing.length)} سورة` : "١١٤ سورة"}
                </span>
                {listenPick === r.id && <Check className="h-4 w-4" />}
              </button>
            ))}
          </div>

          <button className="mp-sheet-btn" disabled={busy} onClick={() => startListen(listenPick)}>
            {busy ? "بيحمّل التوقيتات…" : `شغّل من صفحة ${toAr(page)}`}
          </button>
          <p className="mp-hint">الصوت بيتحمّل من الشبكة وقت السماع بس، والصفحات نفسها شغالة أوفلاين زي ما هي.</p>
        </div>
      </div>
    );
  };

  return (
    <div className={`mp-root flex h-[100dvh] flex-col overflow-hidden${reading ? " mp-read" : ""}`}>
      <style>{`@font-face{font-family:"UthmanicHafs";src:url("${FONT_URL2}") format("woff2");font-weight:400;font-style:normal;font-display:swap;}@font-face{font-family:"Amiri Quran";src:url("${FONT_URL}") format("woff2");font-weight:400;font-style:normal;font-display:swap;}`}</style>

      {/* الشريط الأخضر العلوي — زي v17 بالظبط، وزرار «قراءة» هو مدخل الوضع الكبير */}
      {!reading && (
        <header className="mp-top">
          <div className="mp-top-weave" aria-hidden="true" />
          <div className="mp-top-actions">
            <button className="mp-round" onClick={openListen} aria-label="اسمع الصفحة" title="اسمع الصفحة">
              <Headphones className="h-4 w-4" />
            </button>
            <button className="mp-round mp-read-pill" onClick={enterReading} aria-label="وضع القراءة" title="وضع القراءة">
              <Maximize2 className="h-4 w-4" />
              <span>قراءة</span>
            </button>
            <button className="mp-round" onClick={markHere} aria-label="احفظ مكاني">
              <Bookmark className="h-4 w-4" />
            </button>
            <button className="mp-round" onClick={() => setListOpen(true)} aria-label="قائمة السور">
              <Settings className="h-4 w-4" />
            </button>
          </div>
          <div className="mp-brand">
            <img src={salatiLogo} alt="" className="mp-logo" />
            <span className="mp-brand-ar">صلاتك</span>
            <em>Salati</em>
          </div>
          <Link to="/" aria-label="رجوع" className="mp-round">
            <ChevronLeft className="h-5 w-5" />
          </Link>
        </header>
      )}

      {/* شريط الجزء | السورة | الصفحة */}
      {!reading && (
        <div className="mp-infobar">
          <span className="mp-ib-side">{`الجزء ${toAr(juzHere)} |`}</span>
          <div className="mp-medallion">
            <Ornament />
            <span>{surahHere}</span>
            <Ornament flip />
          </div>
          <span className="mp-ib-side">
            {spread && leftPage != null ? `${toAr(rightPage)}–${toAr(leftPage)}` : `الصفحة ${toAr(page)}`}
          </span>
        </div>
      )}

      {/* وردي: الورد اليومي وتقدم الختمة — الشكل الافتراضي زي ما هو، ده سطر زيادة */}
      {!reading && wird && (
        <button
          type="button"
          className={`mp-wird${wirdDoneToday(wird) ? " is-done" : ""}`}
          onClick={openWird}
          aria-label="وردي"
        >
          <span className="mp-wird-tag"><BookOpen className="h-3.5 w-3.5" />وردي</span>
          {wird.perDay > 0 ? (
            <>
              <span className="mp-wird-chip">
                {wirdDoneToday(wird) && <CheckCircle2 className="h-3 w-3" />}
                {wirdDoneToday(wird) ? "خلصت" : `${toAr(wird.pages)}/${toAr(wird.perDay)}`}
              </span>
              <span className="mp-wird-nums">{`${toAr(wird.read)} من ${toAr(TOTAL_PAGES)} · فاضل ${toAr(daysToKhatma(wird))} يوم للختمة`}</span>
            </>
          ) : (
            <span className="mp-wird-nums">حدد وردك اليومي — ٤ أو ٨ أو ٢٠ صفحة</span>
          )}
          <ChevronRight className="mp-wird-arrow h-3.5 w-3.5" />
          {wird.perDay > 0 && (
            <i className="mp-wird-bar" aria-hidden="true"><b style={{ width: `${khatmaPct(wird)}%` }} /></i>
          )}
        </button>
      )}

      {!reading && restorable && restorable.page !== page && (
        <button className="mp-resume" onClick={() => { go(restorable.page); setRestorable(null); }}>
          <Bookmark className="h-3.5 w-3.5" />
          أكمل من حيث وقفت — صفحة {toAr(restorable.page)}
        </button>
      )}

      {/* الصفحة — بإطار في الوضع العادي، ومالية الشاشة في وضع القراءة */}
      <main className="mp-stage" ref={stageRef} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {reading ? (
          <div className="mp-pages" dir={spread ? "rtl" : "ltr"}>
            {failed && <div className="mp-error">النص مش متحمّل. افتح الصفحة والنت شغال مرة واحدة، وبعدها بتشتغل أوفلاين.</div>}
            {!quran && !failed && <div className="mp-loading">بيتفتح المصحف…</div>}
            {current && rSheetFor(rightPage, true)}
            {current && leftPage != null && rSheetFor(leftPage, false)}
          </div>
        ) : (
          <div className="mp-spread" dir={spread ? "rtl" : "ltr"}>
            {failed && <div className="mp-error">النص مش متحمّل. افتح الصفحة والنت شغال مرة واحدة، وبعدها بتشتغل أوفلاين.</div>}
            {!quran && !failed && <div className="mp-loading">بيتفتح المصحف…</div>}
            {current && sheetFor(rightPage, true)}
            {current && leftPage != null && sheetFor(leftPage, false)}
          </div>
        )}

        {/* التنقل — اللي بعدها على الشمال، اللي قبلها على اليمين */}
        {!reading && (
          <div className="mp-bottom" ref={navRef}>
            {audio.state.active && panelOpen && ayahPanel()}
            {audio.state.active && playerBar()}
            <div className="mp-nav">
            <button className="mp-page-btn" onClick={() => go(page + (spread ? 2 : 1))} disabled={page >= 604} aria-label="الصفحة اللي بعدها">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="mp-progress" aria-hidden="true">
              <i style={{ width: `${(page / 604) * 100}%` }} />
            </div>
            <button className="mp-page-btn" onClick={() => go(page - (spread ? 2 : 1))} disabled={page <= 1} aria-label="الصفحة اللي قبلها">
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              className="mp-page-btn mp-zoom-btn"
              onClick={() => applyZoom(zoom - 0.5)}
              disabled={zoom <= 1.001}
              aria-label="تصغير الصفحة"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              className="mp-page-btn mp-zoom-btn"
              onClick={() => applyZoom(zoom + 0.5)}
              disabled={zoom >= maxZoom - 0.001}
              aria-label="تكبير الصفحة"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            </div>
          </div>
        )}
      </main>

      {/* أدوات وضع القراءة: طبقة عايمة فوق الصورة، دوسة على الصفحة تطلّعها وتخفيها */}
      {reading && tools && (
        <>
          <div className="mp-ov mp-ov-top">
            <button className="mp-ov-btn" onClick={exitReading} aria-label="خروج من وضع القراءة">
              <Minimize2 className="h-5 w-5" />
            </button>
            <span className="mp-ov-label">
              {surahHere} · {pageLabel}
            </span>
            <div className="mp-ov-actions">
              <button className="mp-ov-btn" onClick={openListen} aria-label="اسمع الصفحة">
                <Headphones className="h-4 w-4" />
              </button>
              <button className="mp-ov-btn" onClick={() => applyZoom(zoom - 0.5)} disabled={zoom <= 1.001} aria-label="تصغير الصفحة">
                <ZoomOut className="h-4 w-4" />
              </button>
              <button className="mp-ov-btn" onClick={() => applyZoom(zoom + 0.5)} disabled={zoom >= maxZoom - 0.001} aria-label="تكبير الصفحة">
                <ZoomIn className="h-4 w-4" />
              </button>
              <button className="mp-ov-btn" onClick={markHere} aria-label="احفظ مكاني">
                <Bookmark className="h-4 w-4" />
              </button>
              <button className="mp-ov-btn" onClick={() => setListOpen(true)} aria-label="قائمة السور">
                <Settings className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mp-ov mp-ov-bottom">
            <button className="mp-ov-btn" onClick={() => go(page - (spread ? 2 : 1))} disabled={page <= 1} aria-label="الصفحة اللي قبلها">
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="mp-progress" aria-hidden="true">
              <i style={{ width: `${(page / 604) * 100}%` }} />
            </div>
            <button className="mp-ov-btn" onClick={openWird} aria-label="وردي">
              <BookOpen className="h-4 w-4" />
            </button>
            <button className="mp-ov-btn" onClick={() => go(page + (spread ? 2 : 1))} disabled={page >= 604} aria-label="الصفحة اللي بعدها">
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>

          {restorable && restorable.page !== page && (
            <button className="mp-resume mp-resume-ov" onClick={() => { go(restorable.page); setRestorable(null); }}>
              <Bookmark className="h-3.5 w-3.5" />
              أكمل من حيث وقفت — صفحة {toAr(restorable.page)}
            </button>
          )}
        </>
      )}

      {/* السماع في وضع القراءة: شريط عايم فوق الأدوات */}
      {reading && audio.state.active && (
        <div className="mp-ov mp-ov-audio">
          {panelOpen && ayahPanel()}
          {playerBar()}
        </div>
      )}

      {/* عنصر الصوت — بيتحمّل من الشبكة وقت السماع بس */}
      <audio ref={audio.audioRef} preload="none" playsInline />

      {savedFlash && <div className="mp-toast">تم حفظ مكانك — صفحة {toAr(page)}</div>}
      {wirdFlash && <div className="mp-toast mp-toast-wird">خلصت ورد النهاردة ✓ — ربنا يتقبل</div>}

      {/* ورقة «وردي»: تحديد الورد، التقدم، والتنبيه اليومي */}
      {wirdOpen && wird && (
        <div className="mp-sheet-back" onClick={() => setWirdOpen(false)}>
          <div className="mp-wird-panel" onClick={(e) => e.stopPropagation()}>
            <div className="mp-sheet-head">
              <span>وردي</span>
              <button onClick={() => setWirdOpen(false)} aria-label="إغلاق">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mp-wird-body">
              {!wird.perDay || wirdEdit ? (
                <>
                  <p className="mp-wird-q">كام صفحة في اليوم؟</p>
                  <div className="mp-wird-presets">
                    {[4, 8, 20].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`mp-wird-preset${Number(wirdPick) === n ? " is-on" : ""}`}
                        onClick={() => setWirdPick(String(n))}
                      >
                        <b>{toAr(n)}</b>
                        <span>صفحات</span>
                      </button>
                    ))}
                  </div>
                  <label className="mp-wird-free">
                    <span>أو عدد تاني</span>
                    <input
                      type="number"
                      min={1}
                      max={TOTAL_PAGES}
                      inputMode="numeric"
                      value={wirdPick}
                      onChange={(e) => setWirdPick(e.target.value)}
                      placeholder="١٢"
                    />
                  </label>
                  <button
                    className="mp-sheet-btn"
                    disabled={!(Number(wirdPick) > 0)}
                    onClick={() => {
                      const n = Number(wirdPick);
                      if (n > 0) startWird(n);
                    }}
                  >
                    {wird.perDay > 0 ? "احفظ الورد" : "ابدأ وردي"}
                  </button>
                  <p className="mp-hint">
                    الورد بيبدأ من صفحة {toAr(wird.lastPage)} اللي واقف عندها، وكل صفحة تقلبها لقدّام بتتحسب.
                  </p>
                  {wird.perDay > 0 && (
                    <button className="mp-wird-link" onClick={() => setWirdEdit(false)}>رجوع</button>
                  )}
                </>
              ) : (
                <>
                  <div className={`mp-wird-today${wirdDoneToday(wird) ? " is-done" : ""}`}>
                    <div className="mp-wird-row">
                      <span className="mp-wird-k">النهاردة</span>
                      <span className="mp-wird-v">{toAr(wird.pages)} من {toAr(wird.perDay)} صفحات</span>
                      {wirdDoneToday(wird) ? (
                        <span className="mp-wird-ok"><CheckCircle2 className="h-3.5 w-3.5" /> خلصت</span>
                      ) : (
                        <span className="mp-wird-left">فاضل {toAr(pagesLeftToday(wird))}</span>
                      )}
                    </div>
                    <i className="mp-wird-track"><b style={{ width: `${todayPct(wird)}%` }} /></i>
                  </div>

                  <div className="mp-wird-khatma">
                    <div className="mp-wird-row">
                      <span className="mp-wird-k">الختمة</span>
                      <span className="mp-wird-v">{toAr(wird.read)} من {toAr(TOTAL_PAGES)} صفحة</span>
                      <span className="mp-wird-left">فاضل {toAr(daysToKhatma(wird))} يوم</span>
                    </div>
                    <i className="mp-wird-track"><b style={{ width: `${khatmaPct(wird)}%` }} /></i>
                  </div>

                  <button
                    className="mp-sheet-btn"
                    onClick={() => { go(wird.start); setWirdOpen(false); }}
                  >
                    {wirdDoneToday(wird) ? `اقرا زيادة من صفحة ${toAr(wird.start)}` : `كمّل وردي من صفحة ${toAr(wird.start)}`}
                  </button>

                  <div className="mp-wird-actions">
                    {!wirdDoneToday(wird) && (
                      <button onClick={() => setWirdState(markWirdDone())}>خلصت وردي</button>
                    )}
                    <button onClick={() => { setWirdPick(String(wird.perDay)); setWirdEdit(true); }}>غيّر العدد</button>
                    <button onClick={() => { setWirdState(stopWird()); setWirdEdit(true); setWirdPick(""); }}>وقف الورد</button>
                  </div>

                  <div className="mp-wird-remind">
                    <label className="mp-wird-toggle">
                      <input
                        type="checkbox"
                        checked={wird.remindOn}
                        onChange={(e) => void applyReminder(e.target.checked, wird.remindAt ?? "20:00")}
                      />
                      <span>تنبيه يومي</span>
                    </label>
                    <input
                      type="time"
                      className="mp-wird-time"
                      value={wird.remindAt ?? "20:00"}
                      onChange={(e) => void applyReminder(true, e.target.value)}
                    />
                  </div>
                  <p className="mp-hint">{reminderMsg ?? "التنبيه بيوصلك حتى والتطبيق مقفول."}</p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ورقة الآية عند الضغط المطوّل */}
      {picked && (
        <div className="mp-sheet-back" onClick={() => setPicked(null)}>
          <div className="mp-sheet-menu" onClick={(e) => e.stopPropagation()}>
            <div className="mp-sheet-head">
              <span>سورة {nameOf(picked.surah)} — آية {toAr(picked.ayah)}</span>
              <button onClick={() => setPicked(null)} aria-label="إغلاق">
                <X className="h-4 w-4" />
              </button>
            </div>
            <button className="mp-sheet-btn" onClick={savePick}>
              <Bookmark className="h-4 w-4" />
              احفظ مكاني هنا
            </button>
            <p className="mp-hint">علامة آخر وقفة بتتحفظ لوحدها مع كل صفحة بتفتحها.</p>
          </div>
        </div>
      )}

      {/* قائمة السور */}
      {listOpen && (
        <div className="mp-sheet-back" onClick={() => setListOpen(false)}>
          <div className="mp-list" onClick={(e) => e.stopPropagation()}>
            <div className="mp-sheet-head">
              <span>السور — ١١٤</span>
              <button onClick={() => setListOpen(false)} aria-label="إغلاق">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mp-list-body">
              {surahs.map((s) => (
                <button
                  key={s.n}
                  className={`mp-surah-row ${s.page === page ? "is-here" : ""}`}
                  onClick={() => {
                    go(s.page);
                    setListOpen(false);
                  }}
                >
                  <span className="mp-num">{toAr(s.n)}</span>
                  <span className="mp-sname">{s.name}</span>
                  <span className="mp-meta">{toAr(s.ayahs)} آية · ص {toAr(s.page)}</span>
                  {mark?.surah === s.n && <Check className="h-3.5 w-3.5 text-[var(--gold)]" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ورقة «اسمع المصحف»: اختيار القارئ والبداية */}
      {listenOpen && listenSheet()}
    </div>
  );
}

/** زخرفة ذهبية صغيرة على جنب اسم السورة */
function Ornament({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 22 22" className="mp-orn" style={flip ? { transform: "scaleX(-1)" } : undefined} aria-hidden="true">
      <path d="M11 1.5 13.4 8.6 20.5 11 13.4 13.4 11 20.5 8.6 13.4 1.5 11 8.6 8.6Z" fill="none" stroke="var(--gold)" strokeWidth="1.1" />
      <circle cx="11" cy="11" r="2.1" fill="var(--gold)" opacity=".55" />
    </svg>
  );
}
