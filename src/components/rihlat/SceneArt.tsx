import type React from "react";
import { useId, useMemo } from "react";
import { tone as paletteOf } from "@/lib/rihlat/palette";
import type { ArtSpec, Motif } from "@/lib/rihlat/types";

/**
 * الرسم المرسوم بالكود لكل مشاهد الرحلات.
 *
 * ده البديل المؤقت لصور إياد: طبقات SVG (سما، ضوء، بعيد، متوسط، قريب) بنفس
 * لوحة ألوان كل مشهد. لما تتحط صورة حقيقية في مكانها، الصورة بتاخد مكان الرسم
 * تلقائيًا (شوف ArtImage) والرسم بيفضل fallback لو الصورة ناقصة.
 *
 * القاعدة: مفيش أشخاص ولا ملامح وجوه — عمارة وطبيعة وأشياء رمزية بس.
 */

const W = 1080;
const H = 1920;

/** عشوائية ثابتة: نفس البذرة = نفس الرسم في كل مرة (مفيش hydration drift). */
function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface MotifProps {
  color: string;
  baseY: number;
  seed: string;
  opacity?: number;
}

/* ---------------- عناصر الرسم ---------------- */

function Stars({ seed, color }: { seed: string; color: string }) {
  const r = useMemo(() => rng(seed + "-stars"), [seed]);
  const dots = useMemo(
    () =>
      Array.from({ length: 70 }, () => ({
        x: r() * W,
        y: r() * 900,
        s: 1 + r() * 2.4,
        o: 0.25 + r() * 0.65,
      })),
    [r],
  );
  return (
    <g>
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.s} fill={color} opacity={d.o} />
      ))}
    </g>
  );
}

function Dunes({ color, baseY, seed, opacity = 1 }: MotifProps) {
  const r = rng(seed + "-dunes");
  const a = 120 + r() * 80;
  const b = 90 + r() * 70;
  return (
    <g fill={color} opacity={opacity}>
      <path d={`M0 ${baseY} C 220 ${baseY - a}, 420 ${baseY - a * 0.4}, 640 ${baseY - b * 0.7} C 830 ${baseY - b}, 960 ${baseY - b * 0.3}, ${W} ${baseY - b * 0.6} L ${W} ${H} L 0 ${H} Z`} />
      <path
        d={`M0 ${baseY + 70} C 260 ${baseY + 10}, 520 ${baseY + 120}, 760 ${baseY + 40} C 900 ${baseY + 4}, 1000 ${baseY + 60}, ${W} ${baseY + 30} L ${W} ${H} L 0 ${H} Z`}
        opacity={0.75}
      />
    </g>
  );
}

function Mountain({ color, baseY, seed, opacity = 1 }: MotifProps) {
  const r = rng(seed + "-mtn");
  const peak = 300 + r() * 180;
  const peak2 = 200 + r() * 160;
  return (
    <g fill={color} opacity={opacity}>
      <path d={`M-40 ${baseY} L 150 ${baseY - peak * 0.55} L 300 ${baseY - peak * 0.3} L 470 ${baseY - peak} L 640 ${baseY - peak * 0.42} L 760 ${baseY - peak2 * 0.6} L 900 ${baseY - peak2 * 0.25} L ${W + 40} ${baseY - peak2 * 0.5} L ${W + 40} ${H} L -40 ${H} Z`} />
      <path
        d={`M-40 ${baseY + 40} L 200 ${baseY - peak * 0.25} L 420 ${baseY + 10} L 620 ${baseY - peak * 0.35} L 820 ${baseY + 20} L ${W + 40} ${baseY - 20} L ${W + 40} ${H} L -40 ${H} Z`}
        opacity={0.55}
      />
    </g>
  );
}

function Sea({ color, baseY, seed, opacity = 1 }: MotifProps) {
  const r = rng(seed + "-sea");
  const bands = Array.from({ length: 9 }, (_, i) => ({
    y: baseY + i * 62 + r() * 20,
    w: 0.5 + r() * 0.4,
  }));
  return (
    <g opacity={opacity}>
      <rect x="0" y={baseY} width={W} height={H - baseY} fill={color} />
      {bands.map((b, i) => (
        <rect
          key={i}
          x={W * (0.5 - b.w / 2) * r()}
          y={b.y}
          width={W * b.w}
          height={2.5}
          rx={1.5}
          fill="#FFFFFF"
          opacity={0.06 + i * 0.012}
        />
      ))}
    </g>
  );
}

function Strait({ color, baseY, seed, opacity = 1 }: MotifProps) {
  const r = rng(seed + "-strait");
  return (
    <g fill={color} opacity={opacity}>
      {/* الضفة اليمين */}
      <path d={`M${W} ${baseY - 420} L ${W - 300} ${baseY - 150} L ${W - 340} ${baseY + 30} L ${W} ${baseY + 60} Z`} />
      {/* الضفة الشمال */}
      <path d={`M0 ${baseY - 330} L 250 ${baseY - 90} L 210 ${baseY + 40} L 0 ${baseY + 70} Z`} />
      {/* مية المضيق */}
      <rect x="0" y={baseY + 20} width={W} height={H - baseY - 20} opacity={0.85} />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} x={200 + r() * 500} y={baseY + 70 + i * 48} width={120 + r() * 260} height={2} rx={1} fill="#FFFFFF" opacity={0.07} />
      ))}
    </g>
  );
}

function Ship({ color, baseY, seed, opacity = 1 }: MotifProps) {
  const r = rng(seed + "-ship");
  const x = 260 + r() * 380;
  const s = 0.85 + r() * 0.35;
  return (
    <g fill={color} opacity={opacity} transform={`translate(${x} ${baseY}) scale(${s})`}>
      <path d="M-150 0 C -120 46, 120 46, 150 0 Z" />
      <rect x="-4" y="-260" width="9" height="262" />
      <path d="M6 -250 C 96 -196, 96 -96, 6 -60 Z" opacity={0.92} />
      <path d="M-6 -240 C -80 -190, -80 -110, -6 -74 Z" opacity={0.72} />
      <path d="M150 0 L 214 -16 L 200 6 Z" opacity={0.9} />
    </g>
  );
}

function City({ color, baseY, seed, opacity = 1 }: MotifProps) {
  const r = rng(seed + "-city");
  const items: React.ReactElement[] = [];
  let x = -40;
  while (x < W + 60) {
    const w = 90 + r() * 120;
    const h = 90 + r() * 150;
    const kind = r();
    if (kind > 0.72) {
      // قبة + مئذنة
      const cx = x + w / 2;
      items.push(
        <g key={`d${x}`}>
          <rect x={x} y={baseY - h} width={w} height={h} rx={4} />
          <path d={`M${cx - w * 0.52} ${baseY - h} A ${w * 0.52} ${w * 0.62} 0 0 1 ${cx + w * 0.52} ${baseY - h} Z`} />
          <rect x={cx + w * 0.3} y={baseY - h - 120} width={12} height={120} />
          <circle cx={cx + w * 0.3 + 6} cy={baseY - h - 130} r={10} />
        </g>,
      );
    } else if (kind > 0.45) {
      items.push(
        <g key={`t${x}`}>
          <rect x={x} y={baseY - h * 0.8} width={w} height={h * 0.8} rx={3} />
          <rect x={x + w * 0.2} y={baseY - h * 0.8 - 34} width={w * 0.6} height={12} />
        </g>,
      );
    } else {
      items.push(<rect key={`b${x}`} x={x} y={baseY - h * 0.62} width={w} height={h * 0.62} rx={3} />);
    }
    x += w + 18 + r() * 30;
  }
  return (
    <g fill={color} opacity={opacity}>
      {items}
    </g>
  );
}

function Walls({ color, baseY, seed, opacity = 1 }: MotifProps) {
  const r = rng(seed + "-walls");
  const merlons = Array.from({ length: 22 }, (_, i) => i);
  return (
    <g fill={color} opacity={opacity}>
      <rect x="-20" y={baseY - 260} width={W + 40} height={H - baseY + 260} />
      {merlons.map((i) => (
        <rect key={i} x={-10 + i * 52} y={baseY - 292} width={30} height={36} />
      ))}
      {Array.from({ length: 3 }, (_, i) => (
        <rect key={`t${i}`} x={160 + i * 300 + r() * 40} y={baseY - 360} width={70} height={110} rx={4} />
      ))}
    </g>
  );
}

function Gate({ color, baseY, seed, opacity = 1 }: MotifProps) {
  return (
    <g fill={color} opacity={opacity}>
      <rect x="-20" y={baseY - 300} width={W + 40} height={H - baseY + 300} />
      <path d={`M 330 ${baseY + 40} L 330 ${baseY - 150} A 210 240 0 0 1 750 ${baseY - 150} L 750 ${baseY + 40} Z`} fill="#000" opacity={0.55} />
      <rect x="300" y={baseY - 190} width="26" height="230" />
      <rect x="754" y={baseY - 190} width="26" height="230" />
      <rect x="290" y={baseY - 220} width="500" height="22" />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={-10 + i * 112} y={baseY - 340} width={34} height={44} />
      ))}
    </g>
  );
}

function Horseshoe({ color, baseY, seed, opacity = 1 }: MotifProps) {
  const r = rng(seed + "-hs");
  return (
    <g fill={color} opacity={opacity}>
      <rect x="-20" y={baseY - 560} width={W + 40} height={H - baseY + 560} opacity={0.35} />
      {[0, 1, 2, 3].map((i) => {
        const x = 40 + i * 260;
        const top = baseY - 470 - (i % 2) * 30;
        return (
          <g key={i}>
            <rect x={x} y={top} width={44} height={480} />
            <path d={`M ${x + 44} ${top + 40} A 108 120 0 1 1 ${x + 232} ${top + 40} L ${x + 232} ${top + 470} L ${x + 44} ${top + 470} Z`} fill="#000" opacity={0.5} />
            <rect x={x + 44} y={top - 30} width={188} height={26} opacity={0.9} />
            <rect x={x + 44} y={top + 470} width={188} height={30} opacity={0.7} />
          </g>
        );
      })}
      <rect x={-20} y={baseY - 80} width={W + 40} height={24} opacity={0.8} />
      {Array.from({ length: 14 }, (_, i) => (
        <circle key={`c${i}`} cx={40 + i * 76} cy={baseY - 120 - r() * 8} r={9} opacity={0.5} />
      ))}
    </g>
  );
}

function Courtyard({ color, baseY, seed, opacity = 1 }: MotifProps) {
  return (
    <g fill={color} opacity={opacity}>
      <rect x="0" y={baseY - 30} width={W} height={H - baseY + 30} />
      <rect x="300" y={baseY + 60} width="480" height={H - baseY - 60} rx="10" fill="#BFE6E0" opacity={0.14} />
      <rect x="330" y={baseY + 110} width="420" height={H - baseY - 160} rx="6" fill="#FFFFFF" opacity={0.06} />
      <rect x="240" y={baseY - 90} width="600" height="70" rx="10" opacity={0.9} />
    </g>
  );
}

function Palms({ color, baseY, seed, opacity = 1 }: MotifProps) {
  const r = rng(seed + "-palm");
  const palms = Array.from({ length: 4 }, (_, i) => ({
    x: 90 + i * 250 + r() * 60,
    h: 300 + r() * 200,
    lean: (r() - 0.5) * 60,
  }));
  return (
    <g fill={color} opacity={opacity}>
      {palms.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${baseY})`}>
          <path d={`M0 0 C ${p.lean * 0.4} ${-p.h * 0.5}, ${p.lean} ${-p.h * 0.8}, ${p.lean} ${-p.h}`} stroke={color} strokeWidth="14" fill="none" />
          {[-1, -0.6, 0, 0.6, 1].map((d, j) => (
            <path
              key={j}
              d={`M ${p.lean} ${-p.h} C ${p.lean + d * 60} ${-p.h - 60}, ${p.lean + d * 120} ${-p.h - 30}, ${p.lean + d * 150} ${-p.h + 30}`}
              stroke={color}
              strokeWidth="11"
              fill="none"
              strokeLinecap="round"
            />
          ))}
        </g>
      ))}
    </g>
  );
}

function Spears({ color, baseY, seed, opacity = 1 }: MotifProps) {
  const r = rng(seed + "-spears");
  return (
    <g stroke={color} opacity={opacity}>
      {Array.from({ length: 16 }, (_, i) => {
        const x = 40 + i * 66 + r() * 20;
        const h = 260 + r() * 240;
        const tilt = (r() - 0.5) * 30;
        return (
          <g key={i}>
            <line x1={x} y1={baseY + 30} x2={x + tilt} y2={baseY - h} strokeWidth={6 - (i % 3)} />
            <path d={`M ${x + tilt} ${baseY - h - 22} L ${x + tilt - 9} ${baseY - h + 6} L ${x + tilt + 9} ${baseY - h + 6} Z`} fill={color} stroke="none" />
          </g>
        );
      })}
    </g>
  );
}

function Banners({ color, baseY, seed, opacity = 1 }: MotifProps) {
  const r = rng(seed + "-ban");
  return (
    <g fill={color} opacity={opacity}>
      {Array.from({ length: 5 }, (_, i) => {
        const x = 80 + i * 210 + r() * 40;
        const h = 260 + r() * 220;
        return (
          <g key={i}>
            <rect x={x} y={baseY - h} width="8" height={h} />
            <path d={`M ${x + 8} ${baseY - h + 10} L ${x + 92} ${baseY - h + 34} L ${x + 8} ${baseY - h + 130} Z`} opacity={0.85} />
          </g>
        );
      })}
    </g>
  );
}

function Manuscript({ color, baseY, seed, opacity = 1 }: MotifProps) {
  const r = rng(seed + "-ms");
  return (
    <g opacity={opacity}>
      <rect x="250" y={baseY - 420} width="580" height="440" rx="18" fill={color} opacity={0.92} />
      <rect x="250" y={baseY - 420} width="24" height="440" rx="12" fill="#000" opacity={0.18} />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={310 + (i % 2) * 0} y={baseY - 380 + i * 40} width={300 + r() * 180} height={8} rx={4} fill="#000" opacity={0.22} />
      ))}
      <circle cx="720" cy={baseY - 120} r="42" fill="none" stroke="#000" strokeWidth="5" opacity={0.22} />
      <circle cx="720" cy={baseY - 120} r="22" fill="none" stroke="#000" strokeWidth="4" opacity={0.18} />
    </g>
  );
}

function Lantern({ color, baseY, seed, opacity = 1 }: MotifProps) {
  const r = rng(seed + "-lan");
  const x = 620 + r() * 180;
  return (
    <g opacity={opacity}>
      <line x1={x} y1={0} x2={x} y2={baseY - 520} stroke={color} strokeWidth="4" opacity={0.5} />
      <g transform={`translate(${x} ${baseY - 460})`}>
        <path d="M-40 0 L 40 0 L 26 120 L -26 120 Z" fill={color} opacity={0.95} />
        <path d="M-30 0 L 30 0 L 18 100 L -18 100 Z" fill="#F7DFA6" opacity={0.35} />
        <rect x="-46" y="-16" width="92" height="16" rx="6" fill={color} />
        <rect x="-30" y="120" width="60" height="12" rx="5" fill={color} />
      </g>
    </g>
  );
}

function StarsMotif({ color, baseY, seed, opacity = 1 }: MotifProps) {
  const r = rng(seed + "-stm");
  return (
    <g fill={color} opacity={opacity}>
      {Array.from({ length: 11 }, (_, i) => {
        const x = 90 + i * 90 + r() * 40;
        const y = 260 + r() * 420;
        const s = 10 + r() * 8;
        return <circle key={i} cx={x} cy={y} r={s} />;
      })}
    </g>
  );
}

function motif(name: Motif | undefined, props: MotifProps) {
  switch (name) {
    case "dunes":
      return <Dunes {...props} />;
    case "mountain":
      return <Mountain {...props} />;
    case "sea":
      return <Sea {...props} />;
    case "strait":
      return <Strait {...props} />;
    case "ship":
      return <Ship {...props} />;
    case "city":
      return <City {...props} />;
    case "walls":
      return <Walls {...props} />;
    case "gate":
      return <Gate {...props} />;
    case "horseshoe":
      return <Horseshoe {...props} />;
    case "courtyard":
      return <Courtyard {...props} />;
    case "palms":
      return <Palms {...props} />;
    case "spears":
      return <Spears {...props} />;
    case "banners":
      return <Banners {...props} />;
    case "manuscript":
      return <Manuscript {...props} />;
    case "lantern":
      return <Lantern {...props} />;
    case "stars":
      return <StarsMotif {...props} />;
    default:
      return null;
  }
}

/* ---------------- الرسم كامل ---------------- */

export function SceneArt({ spec, className = "" }: { spec: ArtSpec; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const p = paletteOf(spec.tone);
  const seed = spec.seed ?? spec.tone;
  const skyId = `sky-${uid}`;
  const glowId = `glow-${uid}`;
  const hazeId = `haze-${uid}`;
  const vigId = `vig-${uid}`;
  const grainId = `grain-${uid}`;

  const lightY = spec.light === "moon" ? 330 : 560;

  return (
    <svg
      className={`rh-art ${className}`}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.sky[0]} />
          <stop offset="58%" stopColor={p.sky[1]} />
          <stop offset="100%" stopColor={p.sky[2]} />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={p.glow} stopOpacity="0.85" />
          <stop offset="45%" stopColor={p.glow} stopOpacity="0.25" />
          <stop offset="100%" stopColor={p.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={hazeId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.sky[2]} stopOpacity="0" />
          <stop offset="100%" stopColor={p.sky[2]} stopOpacity="0.75" />
        </linearGradient>
        <radialGradient id={vigId} cx="50%" cy="46%" r="72%">
          <stop offset="55%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.62" />
        </radialGradient>
        <pattern id={grainId} width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.6" fill="#FFFFFF" opacity="0.05" />
          <circle cx="4" cy="3.5" r="0.5" fill="#000000" opacity="0.06" />
        </pattern>
      </defs>

      <rect width={W} height={H} fill={`url(#${skyId})`} />

      <g className="rh-art-sky">
        {spec.light !== "none" && <circle cx={W * 0.62} cy={lightY} r="520" fill={`url(#${glowId})`} />}
        {spec.light === "moon" && <circle cx={W * 0.62} cy={lightY} r="46" fill={p.glow} opacity="0.85" />}
        {spec.light === "sun" && <circle cx={W * 0.62} cy={lightY} r="66" fill={p.glow} opacity="0.9" />}
        {spec.light === "moon" && <Stars seed={seed} color={p.glow} />}
        {spec.rays && (
          <g opacity="0.16" fill={p.glow}>
            <path d={`M${W * 0.62} ${lightY} L ${W * 0.1} ${H} L ${W * 0.34} ${H} Z`} />
            <path d={`M${W * 0.62} ${lightY} L ${W * 0.62} ${H} L ${W * 0.82} ${H} Z`} />
            <path d={`M${W * 0.62} ${lightY} L ${W * 1.05} ${H} L ${W * 0.86} ${H} Z`} />
          </g>
        )}
      </g>

      {/* بعيد */}
      <g className="rh-art-far">{motif(spec.far, { color: p.far, baseY: 1140, seed: seed + "f", opacity: 0.9 })}</g>
      <rect x="0" y="960" width={W} height="420" fill={`url(#${hazeId})`} opacity="0.55" />

      {/* متوسط */}
      <g className="rh-art-mid">{motif(spec.mid, { color: p.mid, baseY: 1500, seed: seed + "m", opacity: 1 })}</g>

      {/* قريب */}
      <g className="rh-art-near">{motif(spec.near, { color: p.near, baseY: 1760, seed: seed + "n", opacity: 1 })}</g>

      <rect width={W} height={H} fill={`url(#${vigId})`} />
      <rect width={W} height={H} fill={`url(#${grainId})`} />
    </svg>
  );
}

export default SceneArt;
