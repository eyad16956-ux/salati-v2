import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Bookmark, List, Moon, Sun, Type, X, Check } from "lucide-react";
import { assetUrl } from "@/lib/api";
import { getSettings, setSettings } from "@/lib/storage";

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
  const textRef = useRef<HTMLDivElement | null>(null);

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
      if (!force && fitFor.current === page) return;
      const el = textRef.current;
      const box = frameRef.current;
      if (!el || !box) return;
      const base = BASE;
      const avail = box.clientHeight - 44;
      if (avail <= 0) return;
      el.style.lineHeight = "2.3";
      el.style.fontSize = `${base}px`;
      const h0 = el.scrollHeight;
      if (!h0) return;
      const lines0 = Math.max(1, Math.round(h0 / (base * 2.3)));
      let f = Math.sqrt((avail * base) / (lines0 * 2.3));
      f = Math.min(Math.max(f, base * 0.52), base * 1.7);
      el.style.fontSize = `${f}px`;
      const h1 = el.scrollHeight || 1;
      f = Math.min(Math.max(f * Math.sqrt((avail * 0.93) / h1), base * 0.52), base * 1.7);
      const locked =
        typeof document === "undefined" || !document.fonts || document.fonts.status === "loaded";
      if (locked) fitFor.current = page;
      setFitPx(f);
    };
    measure();
    /* الخط القرآني بيتحمّل بعد أول رسم، فبنعيد القياس لحد ما يستقر */
    const timers = [120, 500].map((t) => window.setTimeout(() => measure(), t));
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

  return (
    <div className="mp-root flex h-[100dvh] flex-col overflow-hidden">
      <style>{`@font-face{font-family:"Amiri Quran";src:url("${FONT_URL}") format("woff2");font-weight:400;font-style:normal;font-display:swap;}`}</style>

      {/* الشريط العلوي */}
      <header className="mp-bar">
        <Link to="/" aria-label="رجوع" className="mp-icon">
          <ArrowRight className="h-5 w-5" />
        </Link>
        <div className="mp-title">
          <span>المصحف</span>
          {current && <em>الجزء {toAr(current.juz)}</em>}
        </div>
        <div className="flex items-center gap-1">
          <button className="mp-icon" onClick={() => changeSize(-1)} aria-label="تصغير الخط">
            <span className="mp-a mp-a-sm">أ</span>
          </button>
          <button className="mp-icon" onClick={() => changeSize(1)} aria-label="تكبير الخط">
            <span className="mp-a">أ</span>
          </button>
          <button className="mp-icon" onClick={toggleDark} aria-label="الوضع الليلي">
            {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button className="mp-icon" onClick={() => setListOpen(true)} aria-label="قائمة السور">
            <List className="h-5 w-5" />
          </button>
        </div>
      </header>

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
          <article className="mp-paper">
            <div className="mp-frame" ref={frameRef}>
              {blocks.map((b) => (
                <section key={b.s}>
                  <div className="mp-surah">
                    <i className="mp-diamond" />
                    <span>سورة {nameOf(b.s)}</span>
                    <i className="mp-diamond" />
                  </div>
                  {b.s !== 1 && b.s !== 9 && <div className="mp-bism">{quran.bismillah}</div>}
                  <div ref={textRef} className="mp-text" style={{ fontSize: fitPx * FACTORS[sizeIdx] }}>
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
            <div className="mp-foot">
              <i className="mp-diamond" />
              <span>{toAr(current.n)}</span>
              <i className="mp-diamond" />
            </div>
          </article>
        )}
      </main>

      {/* التنقل */}
      <nav className="mp-nav">
        <button className="mp-page-btn" onClick={() => go(page + 1)} disabled={page >= 604}>
          الصفحة اللي بعدها
        </button>
        <div className="mp-progress" aria-hidden="true">
          <i style={{ width: `${(page / 604) * 100}%` }} />
        </div>
        <button className="mp-page-btn" onClick={() => go(page - 1)} disabled={page <= 1}>
          الصفحة اللي قبلها
        </button>
      </nav>

      {/* ورقة الآية عند الضغط المطوّل */}
      {picked && (
        <div className="mp-sheet-back" onClick={() => setPicked(null)}>
          <div className="mp-sheet" onClick={(e) => e.stopPropagation()}>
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
