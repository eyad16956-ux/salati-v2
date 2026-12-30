import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Globe2, Sunrise, Sunset } from "lucide-react";
import { getSettings, getSavedLocation } from "@/lib/storage";
import { IslamicOrnament } from "@/components/ramadan-art";
import { worldRings } from "@/lib/world-land";

export const Route = createFileRoute("/athan-world")({
  head: () => ({
    meta: [
      { title: "الأذان بيلف الأرض — صلاتك" },
      { name: "description", content: "خط الفجر وخط المغرب بيتحركوا على الكرة الأرضية في الوقت الحقيقي." },
    ],
  }),
  component: AthanWorld,
});

/* ------------------------------------------------------------------ */
/*  الشمس: موقعها تحت الشمسية + خط الفجر/المغرب — حساب فلكي حقيقي      */
/* ------------------------------------------------------------------ */
const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const wrap180 = (d: number) => ((d + 540) % 360) - 180;

/** النقطة تحت الشمس (خط عرض/طول) في لحظة معينة. */
function subsolar(date: Date) {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const n = jd - 2451545.0;
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * RAD;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const eps = (23.439 - 0.0000004 * n) * RAD;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda)) * DEG;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)) * DEG;
  const gmst = (18.697374558 + 24.06570982441908 * n) % 24;
  const lon = wrap180(ra - gmst * 15);
  return { lat: dec, lon };
}

/** ساعة محلية شمسية تقريبية لخط طول معين (٠ = منتصف الليل). */
function solarHour(lon: number, sunLon: number) {
  return (((lon - sunLon) / 15 + 12) % 24 + 24) % 24;
}

/** شروق وغروب الشمس لمدينة، بساعات UTC. */
function riseSet(lat: number, lon: number, date: Date) {
  const sun = subsolar(date);
  const cosH =
    (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(sun.lat * RAD)) /
    (Math.cos(lat * RAD) * Math.cos(sun.lat * RAD));
  if (cosH > 1 || cosH < -1) return null; // شمس لا تغرب/لا تشرق
  const H = Math.acos(cosH) * DEG;
  const noon = 12 - (lon - sun.lon) / 15;
  return { rise: ((noon - H / 15) % 24 + 24) % 24, set: ((noon + H / 15) % 24 + 24) % 24 };
}

type City = { ar: string; lat: number; lon: number };

const CITIES: City[] = [
  { ar: "مكة", lat: 21.42, lon: 39.83 },
  { ar: "المدينة", lat: 24.47, lon: 39.61 },
  { ar: "القاهرة", lat: 30.04, lon: 31.24 },
  { ar: "إسطنبول", lat: 41.01, lon: 28.98 },
  { ar: "دبي", lat: 25.2, lon: 55.27 },
  { ar: "كراتشي", lat: 24.86, lon: 67.01 },
  { ar: "دلهي", lat: 28.61, lon: 77.21 },
  { ar: "جاكرتا", lat: -6.2, lon: 106.85 },
  { ar: "كوالالمبور", lat: 3.14, lon: 101.69 },
  { ar: "طوكيو", lat: 35.68, lon: 139.69 },
  { ar: "سيدني", lat: -33.87, lon: 151.21 },
  { ar: "موسكو", lat: 55.75, lon: 37.62 },
  { ar: "لندن", lat: 51.51, lon: -0.13 },
  { ar: "باريس", lat: 48.86, lon: 2.35 },
  { ar: "نيويورك", lat: 40.71, lon: -74.01 },
  { ar: "لاغوس", lat: 6.52, lon: 3.38 },
  { ar: "نيروبي", lat: -1.29, lon: 36.82 },
  { ar: "ساو باولو", lat: -23.55, lon: -46.63 },
];

/* ------------------------------------------------------------------ */
/*  إسقاط كروي بسيط: الكرة من ناحية موقع المستخدم                       */
/* ------------------------------------------------------------------ */
const R = 132; // نصف قطر الكرة بالبكسل
const CX = 195;
const CY = 178;

function project(lat: number, lon: number, cLat: number, cLon: number) {
  const p = lat * RAD;
  const l = (lon - cLon) * RAD;
  const p0 = cLat * RAD;
  const cosc = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l);
  const x = R * Math.cos(p) * Math.sin(l);
  const y = -R * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l));
  return { x: CX + x, y: CY + y, front: cosc >= 0, depth: cosc };
}

/** نقاط خط الظل (الفجر/المغرب) اللي بتشوفها العين على الكرة. */
function terminator(cLat: number, cLon: number, sun: { lat: number; lon: number }) {
  const n = [
    Math.cos(sun.lat * RAD) * Math.cos(sun.lon * RAD),
    Math.cos(sun.lat * RAD) * Math.sin(sun.lon * RAD),
    Math.sin(sun.lat * RAD),
  ];
  const up = [0, 0, 1];
  const u = [
    up[1] * n[2] - up[2] * n[1],
    up[2] * n[0] - up[0] * n[2],
    up[0] * n[1] - up[1] * n[0],
  ];
  const ul = Math.hypot(u[0], u[1], u[2]) || 1;
  const uu = [u[0] / ul, u[1] / ul, u[2] / ul];
  const v = [
    n[1] * uu[2] - n[2] * uu[1],
    n[2] * uu[0] - n[0] * uu[2],
    n[0] * uu[1] - n[1] * uu[0],
  ];

  const dawn: { x: number; y: number }[] = [];
  const dusk: { x: number; y: number }[] = [];
  const all: { x: number; y: number; front: boolean }[] = [];
  for (let t = 0; t < 360; t += 2) {
    const a = t * RAD;
    const px = uu[0] * Math.cos(a) + v[0] * Math.sin(a);
    const py = uu[1] * Math.cos(a) + v[1] * Math.sin(a);
    const pz = uu[2] * Math.cos(a) + v[2] * Math.sin(a);
    const lat = Math.asin(pz) * DEG;
    const lon = Math.atan2(py, px) * DEG;
    const pt = project(lat, lon, cLat, cLon);
    all.push({ x: pt.x, y: pt.y, front: pt.front });
    if (!pt.front) continue;
    const h = solarHour(lon, sun.lon);
    (h < 12 ? dawn : dusk).push({ x: pt.x, y: pt.y });
  }
  return { dawn, dusk, all };
}

/** مسار المنطقة الليلة: قوس الظل الظاهر + قوس الحافة من ناحية الليل. */
function nightPath(all: { x: number; y: number; front: boolean }[], sun: { lat: number; lon: number }, cLat: number, cLon: number) {
  const n = all.length;
  let bestStart = -1, bestLen = 0;
  for (let i = 0; i < n; i++) {
    if (!all[i].front) continue;
    let len = 0;
    while (len < n && all[(i + len) % n].front) len++;
    if (len > bestLen) { bestLen = len; bestStart = i; }
  }
  if (bestStart < 0 || bestLen < 2) return "";
  const arc = Array.from({ length: bestLen }, (_, k) => all[(bestStart + k) % n]);
  const a = arc[0];
  const b = arc[arc.length - 1];

  const sunPt = project(sun.lat, sun.lon, cLat, cLon);
  const angA = Math.atan2(a.y - CY, a.x - CX);
  const angB = Math.atan2(b.y - CY, b.x - CX);
  const anti = Math.atan2(sunPt.y - CY, sunPt.x - CX) + Math.PI;

  const norm = (x: number) => ((x % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const dFwd = norm(angB - angA);
  const dBack = norm(angA - angB);
  const midFwd = angA + dFwd / 2;
  const midBack = angA - dBack / 2;
  const distToAnti = (x: number) => Math.abs(Math.atan2(Math.sin(x - anti), Math.cos(x - anti)));
  const forward = distToAnti(midFwd) <= distToAnti(midBack);
  const delta = forward ? dFwd : -dBack;

  const steps = 28;
  const limb: string[] = [];
  for (let i = 1; i < steps; i++) {
    const ang = angA + (delta * i) / steps;
    limb.push(`${(CX + R * Math.cos(ang)).toFixed(1)} ${(CY + R * Math.sin(ang)).toFixed(1)}`);
  }
  return `${pathFrom(arc)}${limb.length ? " L" + limb.join(" L") : ""} Z`;
}

function pathFrom(points: { x: number; y: number }[]) {
  if (points.length < 2) return "";
  return points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
}

/* ------------------------------------------------------------------ */

function AthanWorld() {
  const lang = getSettings().lang === "en" ? "en" : "ar";
  const ar = lang === "ar";
  const [now, setNow] = useState(() => new Date());
  const saved = useMemo(() => {
    const loc = getSavedLocation();
    return loc && typeof loc.lat === "number" ? loc : { lat: 30.0444, lon: 31.2357, label: "القاهرة" };
  }, []);
  const raf = useRef<number | null>(null);

  // الصفحة دي بتفتح لوحدها من غير الرئيسية، فلازم تطبّق الوضع الغامق بنفسها
  useEffect(() => {
    const s = getSettings();
    const el = document.documentElement;
    el.classList.toggle("dark", !!s.dark);
    el.classList.toggle("ramadan", !!s.ramadan);
    el.lang = s.lang;
    el.dir = s.lang === "ar" ? "rtl" : "ltr";
  }, []);

  // تحديث كل ثانية؛ الرسم نفسه بيتغير كل دقيقة (الشمس بتتحرك ٠.٢٥° في الدقيقة)
  useEffect(() => {
    let alive = true;
    const tick = () => {
      if (!alive) return;
      setNow(new Date());
      raf.current = window.setTimeout(tick, 1000) as unknown as number;
    };
    tick();
    return () => {
      alive = false;
      if (raf.current) window.clearTimeout(raf.current);
    };
  }, []);

  const sun = useMemo(() => subsolar(now), [now]);
  const term = useMemo(() => terminator(saved.lat, saved.lon, sun), [saved, sun]);
  const { dawn, dusk } = term;
  const nightD = useMemo(() => nightPath(term.all, sun, saved.lat, saved.lon), [term, sun, saved]);
  const coast = useMemo(() => {
    const out: string[] = [];
    for (const ring of worldRings()) {
      let seg: { x: number; y: number }[] = [];
      for (const pt of ring) {
        const p = project(pt.lat, pt.lon, saved.lat, saved.lon);
        if (p.front) seg.push(p);
        else {
          if (seg.length > 1) out.push(pathFrom(seg));
          seg = [];
        }
      }
      if (seg.length > 1) out.push(pathFrom(seg));
    }
    return out;
  }, [saved]);

  const utcHours = now.getUTCHours() + now.getUTCMinutes() / 60;

  const lit = useMemo(() => {
    return CITIES.map((c) => {
      const p = project(c.lat, c.lon, saved.lat, saved.lon);
      const rs = riseSet(c.lat, c.lon, now);
      let state: "night" | "day" | "maghrib" | "fajr" = "night";
      if (rs) {
        const mins = (h: number) => h * 60;
        const t = utcHours * 60;
        const near = (a: number, b: number) => Math.min(Math.abs(t - a), Math.abs(t - b));
        if (near(mins(rs.set), mins(rs.set) + 1440) < 9) state = "maghrib";
        else if (near(mins(rs.rise), mins(rs.rise) + 1440) < 9) state = "fajr";
        else if (t > mins(rs.rise) && t < mins(rs.set)) state = "day";
      }
      return { ...c, ...p, state };
    }).sort((a, b) => b.depth - a.depth);
  }, [saved, now, utcHours]);

  const me = project(saved.lat, saved.lon, saved.lat, saved.lon);
  const lighting = lit.filter((c) => c.state === "maghrib" || c.state === "fajr");

  const clock = now.toLocaleTimeString(ar ? "ar-EG" : "en-GB", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* رأس الصفحة */}
      <header className="relative overflow-hidden rounded-b-[34px] border-b border-gold/30 bg-primary px-5 pb-6 pt-5 text-primary-foreground">
        <IslamicOrnament className="pointer-events-none absolute -left-8 -top-10 h-40 w-40 opacity-20" />
        <div className="relative flex items-center justify-between">
          <button onClick={() => history.back()} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10">
            {ar ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          <div className="text-center">
            <div className="text-[15px] font-black">الأذان بيلف الأرض</div>
            <div className="mt-0.5 text-[10.5px] opacity-80">خط الفجر وخط المغرب بيتحركوا دلوقتي</div>
          </div>
          <div className="flex h-9 min-w-9 items-center justify-center rounded-full bg-white/10 px-2 text-[11px] font-bold" dir="ltr">
            {clock}
          </div>
        </div>
      </header>

      {/* الكرة */}
      <section className="relative mx-auto mt-4 w-full max-w-[420px] px-2">
        <svg viewBox="0 0 390 356" className="w-full" role="img" aria-label="الأرض وخط الفجر والمغرب">
          <defs>
            <radialGradient id="earthGlow" cx="50%" cy="42%" r="58%">
              <stop offset="0%" stopColor="#F8F2E5" />
              <stop offset="70%" stopColor="#EFE4CC" />
              <stop offset="100%" stopColor="#E2D3B4" />
            </radialGradient>
            <radialGradient id="nightWash" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#073F32" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#052A22" stopOpacity="0.94" />
            </radialGradient>
            <clipPath id="globeClip">
              <circle cx={CX} cy={CY} r={R} />
            </clipPath>
          </defs>

          {/* الكرة نفسها */}
          <circle cx={CX} cy={CY} r={R} fill="url(#earthGlow)" stroke="var(--leaf-gold)" strokeWidth="1.6" />
          <circle cx={CX} cy={CY} r={R - 7} fill="none" stroke="var(--leaf-gold)" strokeWidth="0.8" opacity="0.45" strokeDasharray="2 6" />

          <g clipPath="url(#globeClip)">
            {/* خطوط الطول والعرض — باهتة، بتدّي إحساس الكرة */}
            {[-60, -30, 0, 30, 60].map((lat) => (
              <ellipse
                key={lat}
                cx={CX}
                cy={CY - R * Math.sin(lat * RAD)}
                rx={R * Math.cos(lat * RAD)}
                ry={R * Math.cos(lat * RAD) * 0.16}
                fill="none"
                stroke="var(--leaf-gold)"
                strokeWidth="0.5"
                opacity="0.22"
              />
            ))}
            {[-120, -90, -60, -30, 0, 30, 60, 90, 120].map((lon) => (
              <ellipse
                key={lon}
                cx={CX}
                cy={CY}
                rx={Math.abs(R * Math.sin(lon * RAD)) || 0.1}
                ry={R}
                fill="none"
                stroke="var(--leaf-gold)"
                strokeWidth="0.5"
                opacity="0.18"
              />
            ))}

            {/* الجانب الليله: المنطقة اللي الشمس مش طالعة عليه */}
            <path d={nightD} fill="url(#nightWash)" opacity="0.5" />

            {/* سواحل العالم — خطوط رفيعة، إحساس ورقي */}
            {coast.map((d, i) => (
              <path key={i} d={d} fill="none" stroke="#0B513B" strokeWidth="0.7" opacity="0.38" strokeLinejoin="round" />
            ))}

            {/* خط الفجر وخط المغرب */}
            <path d={pathFrom(dawn)} fill="none" stroke="#C6A45A" strokeWidth="2.6" strokeLinecap="round" />
            <path d={pathFrom(dusk)} fill="none" stroke="#B4853C" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="7 4" />
          </g>

          {/* المدن */}
          {lit.filter((c) => c.front).map((c) => (
            <g key={c.ar}>
              {(c.state === "maghrib" || c.state === "fajr") && (
                <>
                  <circle cx={c.x} cy={c.y} r="9" fill="#C6A45A" opacity="0.28" />
                  <circle cx={c.x} cy={c.y} r="5.5" fill="#C6A45A" opacity="0.45" />
                </>
              )}
              <circle cx={c.x} cy={c.y} r="2.4" fill={c.state === "day" ? "#0B513B" : c.state === "night" ? "#6B7F76" : "#C6A45A"} />
            </g>
          ))}

          {/* موقع المستخدم */}
          <g>
            <circle cx={me.x} cy={me.y} r="12" fill="#073F32" opacity="0.14" />
            <circle cx={me.x} cy={me.y} r="6" fill="#073F32" stroke="#F8F2E5" strokeWidth="1.6" />
            <text x={me.x} y={me.y + 20} textAnchor="middle" className="fill-foreground" style={{ fontSize: 9.5, fontWeight: 800 }}>
              {saved.label || "أنت"}
            </text>
          </g>
        </svg>

        {/* المفتاح */}
        <div className="mx-3 -mt-1 flex items-center justify-center gap-4 text-[10.5px] font-bold text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Sunrise className="h-3.5 w-3.5" style={{ color: "#C6A45A" }} /> خط الفجر
          </span>
          <span className="flex items-center gap-1.5">
            <Sunset className="h-3.5 w-3.5" style={{ color: "#B4853C" }} /> خط المغرب
          </span>
          <span className="flex items-center gap-1.5">
            <Globe2 className="h-3.5 w-3.5" /> أنت
          </span>
        </div>
      </section>

      {/* اللي بيأذن دلوقتي */}
      <section className="mx-4 mt-5 rounded-[26px] border border-gold/40 bg-card p-4 shadow-[var(--shadow-card)]">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[12.5px] font-black text-foreground">{ar ? "بيأذن دلوقتي" : "Adhan right now"}</span>
          <span className="text-[10.5px] font-bold text-muted-foreground">{lighting.length}</span>
        </div>
        {lighting.length === 0 ? (
          <p className="text-[11px] text-muted-foreground">{ar ? "مفيش مدينة في وقت الأذان في الدقيقة دي." : "No city is at its adhan this minute."}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {lighting.map((c) => (
              <span key={c.ar} className="rounded-full bg-gold/15 px-3 py-1 text-[11px] font-bold text-foreground">
                {c.state === "fajr" ? (ar ? "فجر " : "Fajr ") : (ar ? "مغرب " : "Maghrib ")}
                {c.ar}
              </span>
            ))}
          </div>
        )}
        <p className="mt-3 text-[10.5px] leading-relaxed text-muted-foreground">
          {ar
            ? "الخطين بيتحركوا مع الشمس كل دقيقة. كل مدينة بتنوّر لحظة أذانها."
            : "Both lines follow the sun every minute. Each city lights up at its adhan."}
        </p>
      </section>
    </div>
  );
}
