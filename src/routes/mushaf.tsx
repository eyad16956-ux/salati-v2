import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bookmark, Check, ChevronLeft, ChevronRight, Settings, X } from "lucide-react";
import { assetUrl } from "@/lib/api";
import { getSettings, setSettings } from "@/lib/storage";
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

/* ------------------------------------------------------------------ */
/*  الصفحة                                                             */
/* ------------------------------------------------------------------ */

function MushafPage() {
  const [quran, setQuran] = useState<Quran | null>(null);
  const [manifest, setManifest] = useState<Record<number, { surah: string; juz: number }> | null>(null);
  const [imgOk, setImgOk] = useState(false);
  const [sheetBox, setSheetBox] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const navRef = useRef<HTMLDivElement | null>(null);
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
          return;
        }
        const saved = readMark();
        if (saved && saved.page >= 1 && saved.page <= 604) {
          setPage(saved.page);
          setRestorable(saved);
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
  }, []);

  /* اتجاه القلب: عشان الصفحة الجديدة تطلع من ناحية القلب */
  const lastPage = useRef(page);
  const turnDir = page >= lastPage.current ? "next" : "prev";
  useEffect(() => { lastPage.current = page; }, [page]);

  const go = useCallback((next: number) => {
    setImgOk(false);
    setPage((p) => {
      const n = Math.min(604, Math.max(1, next));
      if (n !== p) {
        try {
          const first = quranRef.current?.pages[n - 1]?.first;
          const data = { page: n, surah: first?.[0] ?? 0, ayah: first?.[1] ?? 0 };
          localStorage.setItem(MARK_KEY, JSON.stringify(data));
          setMark(data as Mark);
        } catch {
          /* لا شيء */
        }
      }
      return n;
    });
    setPicked(null);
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
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = touch.current;
    touch.current = null;
    if (!s) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (Math.abs(dx) < 55 || Math.abs(dy) > Math.abs(dx)) return;
    /* v14: القلب لليمين — السحب لليمين = الصفحة اللي بعدها */
    go(dx > 0 ? page + 1 : page - 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(page + 1);
      if (e.key === "ArrowLeft") go(page - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, page]);

  /* الورقة بمقاس الصفحة نفسها (١٠٨٠:١٧٤٧) — تكبر لحد أطول ارتفاع متاح */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const RATIO = 1080 / 1747;
    const fit = () => {
      const cs = window.getComputedStyle(el);
      const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      const navH = navRef.current?.offsetHeight ?? 0;
      const availH = el.clientHeight - padY - navH;
      const availW = el.clientWidth - padX;
      if (availH <= 0 || availW <= 0) return;
      let h = availH;
      let w = h * RATIO;
      if (w > availW) {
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
  }, []);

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

  const meta = manifest?.[page];
  const surahHere = meta?.surah || (current ? nameOf(current.first[0]) : "");
  const juzHere = meta?.juz || current?.juz || 1;

  return (
    <div className="mp-root flex h-[100dvh] flex-col overflow-hidden">
      <style>{`@font-face{font-family:"UthmanicHafs";src:url("${FONT_URL2}") format("woff2");font-weight:400;font-style:normal;font-display:swap;}@font-face{font-family:"Amiri Quran";src:url("${FONT_URL}") format("woff2");font-weight:400;font-style:normal;font-display:swap;}`}</style>

      {/* الشريط الأخضر العلوي */}
      <header className="mp-top">
        <div className="mp-top-weave" aria-hidden="true" />
        <div className="mp-top-actions">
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

      {/* شريط الجزء | السورة | الصفحة */}
      <div className="mp-infobar">
        <span className="mp-ib-side">{`الجزء ${toAr(juzHere)} |`}</span>
        <div className="mp-medallion">
          <Ornament />
          <span>{surahHere}</span>
          <Ornament flip />
        </div>
        <span className="mp-ib-side">الصفحة {toAr(page)}</span>
      </div>

      {restorable && restorable.page !== page && (
        <button className="mp-resume" onClick={() => { go(restorable.page); setRestorable(null); }}>
          <Bookmark className="h-3.5 w-3.5" />
          أكمل من حيث وقفت — صفحة {toAr(restorable.page)}
        </button>
      )}

      {/* الورقة */}
      <main className="mp-stage" ref={stageRef} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {failed && <div className="mp-error">النص مش متحمّل. افتح الصفحة والنت شغال مرة واحدة، وبعدها بتشتغل أوفلاين.</div>}
        {!quran && !failed && <div className="mp-loading">بيتفتح المصحف…</div>}

        {current && (
          <article className="mp-sheet" style={sheetBox.w ? { width: sheetBox.w, height: sheetBox.h } : undefined}>
            <div className="mp-sheet-inner">
              <i className="mp-corner mp-c1" aria-hidden="true" />
              <i className="mp-corner mp-c2" aria-hidden="true" />
              <i className="mp-corner mp-c3" aria-hidden="true" />
              <i className="mp-corner mp-c4" aria-hidden="true" />
              <div
                className="mp-frame"
                ref={frameRef}
                onPointerDown={startPress}
                onPointerUp={endPress}
                onPointerLeave={endPress}
                onPointerCancel={endPress}
                onContextMenu={(e) => e.preventDefault()}
              >
                <img
                  key={page}
                  className={`mp-page-img mp-in-${turnDir} ${imgOk ? "is-on" : ""}`}
                  src={pageImg(page)}
                  alt={`صفحة ${toAr(page)} من المصحف`}
                  draggable={false}
                  onLoad={() => setImgOk(true)}
                  onError={() => setImgOk(false)}
                />
                {!imgOk && <div className="mp-img-wait">بتفتح الصفحة…</div>}
              </div>
            </div>
          </article>
        )}

        {/* التنقل — الاتجاه الجديد: اللي بعدها على اليمين، اللي قبلها على الشمال */}
        <div className="mp-nav" ref={navRef}>
          <button className="mp-page-btn" onClick={() => go(page - 1)} disabled={page <= 1} aria-label="الصفحة اللي قبلها">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="mp-progress" aria-hidden="true">
            <i style={{ width: `${(page / 604) * 100}%` }} />
          </div>
          <button className="mp-page-btn" onClick={() => go(page + 1)} disabled={page >= 604} aria-label="الصفحة اللي بعدها">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </main>


      {savedFlash && <div className="mp-toast">تم حفظ مكانك — صفحة {toAr(page)}</div>}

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
