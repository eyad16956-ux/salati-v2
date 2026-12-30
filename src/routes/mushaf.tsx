import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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

type Ayah = [number, number, string];
type PageData = { n: number; juz: number; a: Ayah[] };
type Surah = { n: number; name: string; ayahs: number; page: number; type: string };
type Quran = { bismillah: string; surahs: Surah[]; pages: PageData[] };

const FONT_URL = assetUrl("fonts/amiri-quran.woff2");
const DATA_URL = assetUrl("quran.json");
const FONT_KEY = "salati.mushaf.font";
const MARK_KEY = "salati.mushaf.mark";
/** مقاسات الخط: معامل على حجم الصفحة المضبوط، مش حجم مطلق */
const FACTORS = [0.85, 1, 1.18, 1.38];
const BASE = 23;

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
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [sizeIdx, setSizeIdx] = useState(1);
  const [dark, setDarkState] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [mark, setMark] = useState<Mark | null>(null);
  const [picked, setPicked] = useState<{ surah: number; ayah: number } | null>(null);
  const [restorable, setRestorable] = useState<Mark | null>(null);
  const [fitPx, setFitPx] = useState(18);
  const pressTimer = useRef<number | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const quranRef = useRef<Quran | null>(null);
  const fitFor = useRef(-1);
  const contentRef = useRef<HTMLDivElement | null>(null);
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
      const raw = localStorage.getItem(FONT_KEY);
      const i = raw === null ? NaN : Number(raw);
      if (Number.isFinite(i) && i >= 0 && i < FACTORS.length) setSizeIdx(i);
      const s = getSettings();
      setDarkState(!!s.dark);
      document.documentElement.classList.toggle("dark", !!s.dark);
    } catch {
      /* لا شيء */
    }
    setMark(readMark());
  }, []);

  const go = useCallback((next: number) => {
    setPage((p) => {
      const n = Math.min(604, Math.max(1, next));
      if (n !== p) {
        try {
          const first = quranRef.current?.pages[n - 1]?.a[0];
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

  const changeSize = (dir: 1 | -1) => {
    const next = Math.min(FACTORS.length - 1, Math.max(0, sizeIdx + dir));
    setSizeIdx(next);
    try {
      localStorage.setItem(FONT_KEY, String(next));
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
    go(dx < 0 ? page + 1 : page - 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(page + 1);
      if (e.key === "ArrowRight") go(page - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, page]);

  /* الصفحة بتتمدد على قد ورقها: الصفحة القصيرة بتكبر، والطويلة بتصغر —
     كل صفحة تبقى ورقة كاملة على الشاشة زي المصحف. */
  useLayoutEffect(() => {
    let alive = true;
    const measure = (force = false) => {
      if (!alive) return;
      if (false && !force && fitFor.current === page) return;
      const el = contentRef.current;
      const box = frameRef.current;
      if (!el || !box) return;
      /* مفيش قياس قبل ما خط المصحف يتحمّل — قياس الخط البديل بيطلع غلط */
      if (typeof document !== "undefined" && document.fonts && document.fonts.status !== "loaded") {
        document.fonts.ready.then(() => measure()).catch(() => {});
        return;
      }
      const avail = box.clientHeight - 22;
      if (avail <= 0) return;
      const setF = (v: number) => {
        el.style.setProperty("--mp-font", `${v}px`);
        return v;
      };
      /* ١) مطابقة تقريبية: النص يساوي مساحة الورقة */
      let f = BASE;
      for (let i = 0; i < 6; i++) {
        setF(f);
        const h = el.getBoundingClientRect().height;
        if (!h) return;
        if (Math.abs(h - avail) < 3) break;
        f = Math.min(Math.max(f * (avail / h), BASE * 0.45), BASE * 1.5);
      }
      /* ٢) الصفحات القصيرة تتشد لحد ما تملا الورقة */
      for (let i = 0; i < 4; i++) {
        setF(f);
        const h = el.getBoundingClientRect().height;
        if (!h || h >= avail * 0.985) break;
        const nf = Math.min(f * Math.min(1.15, avail / h), BASE * 1.5);
        if (nf - f < 0.2) break;
        f = nf;
      }
      /* ٣) ضمان نهائي: مفيش أي سطر مخفي جوه الإطار */
      for (let i = 0; i < 25; i++) {
        setF(f);
        if (box.scrollHeight <= box.clientHeight + 1) break;
        f *= 0.97;
      }
      fitFor.current = page;
      setFitPx(f);
    };
    measure();
    const timers = [80, 240, 700, 1500].map((t) => window.setTimeout(() => measure(), t));
    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    if (fonts) fonts.ready.then(() => measure()).catch(() => {});
    const onResize = () => measure(true);
    window.addEventListener("resize", onResize);
    return () => {
      alive = false;
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("resize", onResize);
    };
  }, [page, quran]);

  const current = quran?.pages[page - 1];
  const surahs = quran?.surahs ?? [];

  /* مجموعات الصفحة: كل سورة بتبدأ على الصفحة بيبقى ليها عنوانها */
  const blocks = useMemo(() => {
    if (!current) return [] as { s: number; ayat: Ayah[] }[];
    const out: { s: number; ayat: Ayah[] }[] = [];
    for (const a of current.a) {
      const last = out[out.length - 1];
      if (last && last.s === a[0]) last.ayat.push(a);
      else out.push({ s: a[0], ayat: [a] });
    }
    return out;
  }, [current]);

  const startPress = (surah: number, ayah: number) => {
    if (pressTimer.current) window.clearTimeout(pressTimer.current);
    pressTimer.current = window.setTimeout(() => {
      setPicked({ surah, ayah });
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
    const first = current?.a[0];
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

  const surahHere = current ? nameOf(current.a[0][0]) : "";

  return (
    <div className="mp-root flex h-[100dvh] flex-col overflow-hidden">
      <style>{`@font-face{font-family:"Amiri Quran";src:url("${FONT_URL}") format("woff2");font-weight:400;font-style:normal;font-display:swap;}`}</style>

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
        <span className="mp-ib-side">{current ? `الجزء ${toAr(current.juz)} |` : ""}</span>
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
      <main className="mp-stage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {failed && <div className="mp-error">النص مش متحمّل. افتح الصفحة والنت شغال مرة واحدة، وبعدها بتشتغل أوفلاين.</div>}
        {!quran && !failed && <div className="mp-loading">بيتفتح المصحف…</div>}

        {current && (
          <article className="mp-sheet">
            <div className="mp-sheet-inner">
              <i className="mp-corner mp-c1" aria-hidden="true" />
              <i className="mp-corner mp-c2" aria-hidden="true" />
              <i className="mp-corner mp-c3" aria-hidden="true" />
              <i className="mp-corner mp-c4" aria-hidden="true" />
              <div className="mp-frame" ref={frameRef}>
                <div
                  className="mp-content"
                  ref={contentRef}
                  style={{ "--mp-font": `${fitPx * FACTORS[sizeIdx]}px` } as React.CSSProperties}
                >
                  {blocks.map((b) => (
                    <section key={b.s}>
                      <div className="mp-surah">
                        <i className="mp-diamond" />
                        <span>سورة {nameOf(b.s)}</span>
                        <i className="mp-diamond" />
                      </div>
                      {b.s !== 1 && b.s !== 9 && <div className="mp-bism">{quran.bismillah}</div>}
                      <div className="mp-text">
                        {b.ayat.map(([s, a, t]) => (
                          <span
                            key={a}
                            className={`mp-ayah ${picked && picked.surah === s && picked.ayah === a ? "is-picked" : ""}`}
                            onPointerDown={() => startPress(s, a)}
                            onPointerUp={endPress}
                            onPointerLeave={endPress}
                            onPointerCancel={endPress}
                            onContextMenu={(e) => e.preventDefault()}
                          >
                            {t}
                            <span className="mp-mark">{toAr(a)}</span>{" "}
                          </span>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </div>
            </div>
          </article>
        )}
      </main>

      {/* تلال الجوامع تحت */}
      <div className="mp-scene" aria-hidden="true">
        <svg viewBox="0 0 390 96" preserveAspectRatio="none">
          <rect x="0" y="54" width="390" height="42" fill="#0E4635" />
          <path d="M0 62 Q30 46 62 56 T128 50 Q160 40 196 52 T262 48 Q300 38 330 52 T390 46 L390 96 L0 96 Z" fill="#14513C" />
          <g fill="#062A20">
            <rect x="40" y="40" width="5" height="26" /><circle cx="42.5" cy="37" r="3.4" />
            <path d="M52 66 V52 q9-9 18 0 v14 Z" />
            <rect x="88" y="46" width="4" height="22" /><circle cx="90" cy="43" r="2.6" />
            <path d="M96 68 V56 q10-10 20 0 v12 Z" />
            <rect x="150" y="34" width="6" height="34" /><circle cx="153" cy="30" r="4" />
            <path d="M164 68 V50 q14-13 28 0 v18 Z" />
            <rect x="216" y="44" width="5" height="24" /><circle cx="218.5" cy="41" r="3" />
            <path d="M226 68 V54 q11-10 22 0 v14 Z" />
            <rect x="286" y="38" width="5" height="30" /><circle cx="288.5" cy="34" r="3.4" />
            <path d="M298 68 V52 q12-11 24 0 v16 Z" />
            <rect x="346" y="48" width="4" height="20" /><circle cx="348" cy="45" r="2.6" />
          </g>
        </svg>
        <div className="mp-nav">
          <button className="mp-page-btn" onClick={() => go(page + 1)} disabled={page >= 604} aria-label="الصفحة اللي بعدها">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="mp-progress" aria-hidden="true">
            <i style={{ width: `${(page / 604) * 100}%` }} />
          </div>
          <button className="mp-page-btn" onClick={() => go(page - 1)} disabled={page <= 1} aria-label="الصفحة اللي قبلها">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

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
