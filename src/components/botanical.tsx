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

/* ---------------- brand mark ---------------- */

export function LeafMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <path d="M20 34 C 10 30 8 18 15 11 C 22 5 31 8 29 17 C 27 25 22 32 20 34 Z" fill="var(--leaf-2)" />
      <path d="M20 34 C 19.5 24 22 16 27.5 10.5" stroke="var(--leaf-vein)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M20.5 25 C 17 23 14.5 20 14 16.5" stroke="var(--leaf-vein)" strokeWidth="1.2" strokeLinecap="round" opacity=".7" />
      <path d="M21 20.5 C 24 19.5 26 17.5 27 15" stroke="var(--leaf-vein)" strokeWidth="1.2" strokeLinecap="round" opacity=".55" />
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
    <div className={`flex items-center gap-2.5 ${className}`}>
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        style={{ background: "#FDF7E7", boxShadow: "0 0 0 1.5px rgba(201,164,77,.85), 0 6px 14px -8px rgba(0,0,0,.6)" }}
      >
        <LeafMark className="h-6 w-6" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[17px] font-black tracking-tight" style={{ color: "#FDF7E7" }}>{name}</span>
        <span className="mt-1 text-[9px] font-bold tracking-[.22em]" style={{ color: "rgba(253,247,231,.6)" }}>{subtitle}</span>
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
