/**
 * Botanical graphics layer — hand-drawn SVG leaves used for the brand mark,
 * the page backdrop and card decorations.
 *
 * Presentation only: no browser APIs, no state, no effects. Safe for SSR and
 * hydration. Colours come from CSS custom properties (see styles.css) so the
 * same shapes work in light and dark mode.
 */

/* ---------------- single leaf ---------------- */

export function LeafBlade({
  className = "",
  fill = "var(--leaf-2)",
  opacity = 1,
}: {
  className?: string;
  fill?: string;
  opacity?: number;
}) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true" style={{ opacity }}>
      <path d="M4 36 C 4 18 18 4 36 4 C 36 22 22 36 4 36 Z" fill={fill} />
      <path d="M4 36 C 14 26 24 16 32 9" stroke="var(--leaf-vein)" strokeWidth="1.4" strokeLinecap="round" opacity=".55" />
      <path d="M13 30 C 13 25 17 21 23 20" stroke="var(--leaf-vein)" strokeWidth="1" strokeLinecap="round" opacity=".35" />
    </svg>
  );
}

/* ---------------- leaf spray (cluster of blades) ---------------- */

export function LeafSpray({
  className = "",
  flip = false,
  opacity = 1,
}: {
  className?: string;
  flip?: boolean;
  opacity?: number;
}) {
  return (
    <svg
      viewBox="0 0 140 140"
      className={className}
      fill="none"
      aria-hidden="true"
      style={{ opacity, transform: flip ? "scaleX(-1)" : undefined }}
    >
      {/* big back blade */}
      <path d="M6 134 C 6 84 44 38 100 24 C 96 78 62 124 6 134 Z" fill="var(--leaf-3)" />
      {/* mid blade */}
      <path d="M6 134 C 18 96 52 62 104 48 C 92 92 56 126 6 134 Z" fill="var(--leaf-2)" />
      {/* front blade */}
      <path d="M14 136 C 34 108 68 84 118 76 C 104 112 70 136 14 136 Z" fill="var(--leaf-1)" />
      {/* stem + veins */}
      <path d="M4 138 C 40 112 74 88 112 70" stroke="var(--leaf-vein)" strokeWidth="1.6" strokeLinecap="round" opacity=".45" />
      <path d="M44 122 C 50 106 62 92 78 84" stroke="var(--leaf-vein)" strokeWidth="1.2" strokeLinecap="round" opacity=".3" />
      <path d="M28 118 C 34 100 48 84 66 74" stroke="var(--leaf-vein)" strokeWidth="1.2" strokeLinecap="round" opacity=".28" />
    </svg>
  );
}

/* ---------------- leaf branch (mockup style) ---------------- */

type P2 = [number, number];

function bezPt(p: P2[], t: number): P2 {
  const u = 1 - t;
  const [a, b, c, d] = p;
  return [
    u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
  ];
}

function bezAng(p: P2[], t: number): number {
  const u = 1 - t;
  const [a, b, c, d] = p;
  const dx = 3 * u * u * (b[0] - a[0]) + 6 * u * t * (c[0] - b[0]) + 3 * t * t * (d[0] - c[0]);
  const dy = 3 * u * u * (b[1] - a[1]) + 6 * u * t * (c[1] - b[1]) + 3 * t * t * (d[1] - c[1]);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

/** Almond leaf from the origin pointing along +x, pointed tip, visible midrib. */
function leafShape(L: number, W: number): string {
  return `M0 0 C ${(0.2 * L).toFixed(1)} ${(-W).toFixed(1)} ${(0.68 * L).toFixed(1)} ${(-0.95 * W).toFixed(1)} ${L.toFixed(1)} ${(-0.04 * W).toFixed(1)} C ${(0.7 * L).toFixed(1)} ${(0.88 * W).toFixed(1)} ${(0.24 * L).toFixed(1)} ${(0.82 * W).toFixed(1)} 0 0 Z`;
}

const BRANCH_SPECS = {
  long: {
    w: 130,
    h: 270,
    stem: [[18, 266], [14, 184], [34, 84], [112, 4]] as P2[],
    leaves: [[0.1, 1, 54], [0.21, -1, 62], [0.32, 1, 62], [0.43, -1, 60], [0.54, 1, 56], [0.65, -1, 50], [0.75, 1, 44], [0.85, -1, 36], [0.94, 1, 26], [1, 0, 30]] as [number, number, number][],
  },
  medium: {
    w: 110,
    h: 190,
    stem: [[16, 186], [14, 140], [34, 62], [92, 6]] as P2[],
    leaves: [[0.18, 1, 44], [0.32, -1, 50], [0.46, 1, 50], [0.6, -1, 46], [0.73, 1, 40], [0.85, -1, 32], [1, 0, 26]] as [number, number, number][],
  },
  pair: {
    w: 80,
    h: 96,
    stem: [[12, 92], [16, 66], [30, 34], [58, 8]] as P2[],
    leaves: [[0.24, 1, 32], [0.42, -1, 40], [0.6, 1, 38], [0.78, -1, 30], [1, 0, 22]] as [number, number, number][],
  },
};

/**
 * A curved stem with paired almond leaves — the hand-drawn branch from the
 * mockup. Decorative only: colour comes from the --branch-* tokens so the same
 * shape stays quiet in dark mode.
 */
export function LeafBranch({
  variant = "long",
  className = "",
  opacity = 1,
  flip = false,
}: {
  variant?: keyof typeof BRANCH_SPECS;
  className?: string;
  opacity?: number;
  flip?: boolean;
}) {
  const spec = BRANCH_SPECS[variant];
  const [p0, p1, p2, p3] = spec.stem;
  const stem = `M${p0[0]} ${p0[1]} C ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]} ${p3[0]} ${p3[1]}`;
  const fills = ["var(--branch-1)", "var(--branch-2)", "var(--branch-3)"];
  return (
    <svg
      viewBox={`0 0 ${spec.w} ${spec.h}`}
      className={className}
      fill="none"
      aria-hidden="true"
      style={{ opacity, transform: flip ? "scaleX(-1)" : undefined }}
    >
      <path d={stem} stroke="var(--branch-2)" strokeWidth={variant === "long" ? 2.4 : 2} strokeLinecap="round" />
      {spec.leaves.map(([t, side, L], i) => {
        const [x, y] = bezPt(spec.stem, t);
        const ang = bezAng(spec.stem, t) + side * 44;
        const W = L * 0.4;
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)})`}>
            <path d={leafShape(L, W)} fill={fills[i % 3]} fillOpacity={side > 0 ? 1 : 0.92} />
            <path
              d={`M${(L * 0.06).toFixed(1)} 0 Q ${(L * 0.45).toFixed(1)} ${(-W * 0.12).toFixed(1)} ${(L * 0.93).toFixed(1)} ${(-W * 0.05).toFixed(1)}`}
              stroke="var(--branch-vein)"
              strokeWidth={Math.max(0.8, L * 0.03)}
              strokeLinecap="round"
              opacity=".55"
            />
            <path
              d={`M${(L * 0.34).toFixed(1)} ${(-W * 0.06).toFixed(1)} Q ${(L * 0.46).toFixed(1)} ${(-W * 0.3).toFixed(1)} ${(L * 0.58).toFixed(1)} ${(-W * 0.4).toFixed(1)}`}
              stroke="var(--branch-vein)"
              strokeWidth="0.7"
              strokeLinecap="round"
              opacity=".35"
            />
            <path
              d={`M${(L * 0.42).toFixed(1)} ${(W * 0.06).toFixed(1)} Q ${(L * 0.54).toFixed(1)} ${(W * 0.28).toFixed(1)} ${(L * 0.66).toFixed(1)} ${(W * 0.38).toFixed(1)}`}
              stroke="var(--branch-vein)"
              strokeWidth="0.7"
              strokeLinecap="round"
              opacity=".35"
            />
          </g>
        );
      })}
    </svg>
  );
}

/* ---------------- brand mark ---------------- */

export function LeafMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <path d="M20 2.5 C 29 8 34.5 17 32.5 25.5 C 30.8 33 25.8 37.5 20 37.5 C 14.2 37.5 9.2 33 7.5 25.5 C 5.5 17 11 8 20 2.5 Z" fill="var(--brand-mark)" />
      <path d="M20 33 C 25 28 27.5 21.5 26.5 14 C 22.5 19 19 23.5 14.5 27" stroke="var(--leaf-badge)" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M20 33 C 19 27 19 22 20.5 17" stroke="var(--leaf-badge)" strokeWidth="1.6" strokeLinecap="round" opacity=".75" />
    </svg>
  );
}

/** Header lock-up: leaf badge + app name + latin wordmark. */
export function BrandLogo({
  name,
  subtitle,
  className = "",
}: {
  name: string;
  subtitle: string;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <LeafMark className="h-9 w-9 shrink-0" />
      <span className="flex flex-col leading-none">
        <span className="text-[17px] font-black tracking-tight" style={{ color: "var(--brand-text)" }}>{name}</span>
        <span className="mt-1 text-[9px] font-bold tracking-[.2em]" style={{ color: "var(--brand-text)", opacity: .7 }}>{subtitle}</span>
      </span>
    </div>
  );
}

/* ---------------- page backdrop ---------------- */

/** Fixed, non-interactive botanical wash behind the whole app. */
export function BotanicalBackdrop() {
  return (
    <div aria-hidden="true" className="botanical-layer pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* top corner fronds */}
      <svg className="absolute -left-24 -top-28 h-[24rem] w-[24rem]" viewBox="0 0 200 200" fill="none">
        <path d="M4 152 C 34 92 92 40 152 18 C 142 82 100 142 40 168 Z" fill="var(--leaf-3)" fillOpacity=".15" />
        <path d="M10 192 C 40 142 100 102 172 92 C 152 142 100 182 40 197 Z" fill="var(--leaf-2)" fillOpacity=".12" />
      </svg>

      {/* right side sprig */}
      <svg className="absolute -right-20 top-[24%] h-64 w-64" viewBox="0 0 160 160" fill="none">
        <path d="M156 8 C 110 26 74 66 62 118 C 106 100 142 60 156 8 Z" fill="var(--leaf-2)" fillOpacity=".14" />
        <path d="M156 84 C 126 86 104 70 96 42 C 126 44 148 60 156 84 Z" fill="var(--leaf-3)" fillOpacity=".12" />
        <path d="M104 150 C 82 138 74 116 80 92 C 100 106 108 128 104 150 Z" fill="var(--leaf-1)" fillOpacity=".1" />
      </svg>

      {/* bottom corner fronds */}
      <svg className="absolute -bottom-28 -left-20 h-[22rem] w-[22rem]" viewBox="0 0 200 200" fill="none">
        <path d="M6 8 C 44 46 70 96 78 152 C 36 128 10 82 6 8 Z" fill="var(--leaf-2)" fillOpacity=".14" />
        <path d="M74 4 C 100 44 112 96 106 150 C 76 120 66 68 74 4 Z" fill="var(--leaf-3)" fillOpacity=".11" />
      </svg>

      {/* bottom right small spray */}
      <svg className="absolute -bottom-14 -right-16 h-60 w-60" viewBox="0 0 160 160" fill="none">
        <path d="M154 154 C 154 108 120 68 66 54 C 72 104 104 142 154 154 Z" fill="var(--leaf-3)" fillOpacity=".12" />
        <path d="M154 154 C 142 118 112 88 64 74 C 74 116 108 148 154 154 Z" fill="var(--leaf-2)" fillOpacity=".1" />
      </svg>
    </div>
  );
}

/* ---------------- sprout illustration (garden card) ---------------- */

export function SproutArt({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      {/* soil shadow */}
      <ellipse cx="32" cy="56" rx="14" ry="3.2" fill="var(--leaf-3)" opacity=".3" />
      {/* stem */}
      <path d="M32 55 C 30 46 30 34 33 22" stroke="var(--leaf-1)" strokeWidth="2.8" strokeLinecap="round" />
      {/* left leaf */}
      <path d="M31 47 C 21 46 12 39 9 28 C 21 27 29 34 31 47 Z" fill="var(--leaf-2)" />
      <path d="M30 45 C 24 40 17 34 12 29" stroke="var(--leaf-1)" strokeWidth="1.2" strokeLinecap="round" opacity=".45" />
      {/* right leaf */}
      <path d="M33 39 C 34 27 42 18 53 15 C 52 27 44 35 33 39 Z" fill="var(--leaf-1)" />
      <path d="M34 38 C 40 32 46 25 51 18" stroke="var(--leaf-soft)" strokeWidth="1.2" strokeLinecap="round" opacity=".5" />
      {/* top bud leaf */}
      <path d="M33 26 C 29 17 33 8 42 4 C 44 14 41 22 33 26 Z" fill="var(--leaf-2)" />
    </svg>
  );
}

export function MosqueSkyline({ className = "", opacity = 0.34 }: { className?: string; opacity?: number }) {
  return (
    <svg viewBox="0 0 360 100" preserveAspectRatio="none" className={className} fill="none" aria-hidden="true" style={{ opacity }}>
      <g fill="var(--leaf-2)">
        {/* far city, softer */}
        <g opacity=".45">
          <rect x="0" y="72" width="30" height="28" />
          <rect x="32" y="64" width="24" height="36" />
          <rect x="58" y="76" width="26" height="24" />
          <rect x="196" y="70" width="26" height="30" />
          <rect x="224" y="62" width="22" height="38" />
          <rect x="300" y="74" width="26" height="26" />
          <rect x="328" y="66" width="32" height="34" />
        </g>
        {/* left minaret */}
        <rect x="40" y="36" width="9" height="64" />
        <rect x="36" y="42" width="17" height="4" />
        <path d="M36 36 H53 L44.5 24 Z" />
        {/* main dome */}
        <path d="M92 100 V74 H104 C 104 54 120 42 138 42 C 156 42 172 54 172 74 H184 V100 Z" />
        <rect x="135" y="34" width="6" height="10" />
        <circle cx="138" cy="32" r="3.5" />
        {/* second dome */}
        <path d="M212 100 V82 H224 C 224 68 234 60 246 60 C 258 60 268 68 268 82 H280 V100 Z" />
        {/* right minaret */}
        <rect x="308" y="42" width="9" height="58" />
        <rect x="304" y="48" width="17" height="4" />
        <path d="M304 42 H321 L312.5 30 Z" />
      </g>
    </svg>
  );
}
