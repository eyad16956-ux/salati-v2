// SSR-safe SVG garden scene. Pure presentation — season/stage come in as props
// (computed client-side by the parent); no browser APIs at module or render scope.
//
// Drawn as an Islamic garden plate: layered depth (sky, far wall, grass bands,
// water, architecture, cypresses, foreground plants) in the same botanical hand
// as the flower plates. The stage decides how much of the garden exists.
import {
  GARDEN_SLOTS, SEASON_PALETTE, SEASON_PALETTE_DARK, STAGES,
  type Season, type SeasonPalette,
} from "@/lib/garden-core";
import { FLOWER_ART, STAGE_ART } from "@/lib/flower-art";

export interface GardenSceneProps {
  stage: number;
  season: Season;
  placements?: Record<string, string | null>;
  onSlotTap?: (slotId: string) => void;
  placementMode?: boolean;
  selectedFlower?: string | null;
  className?: string;
  /** Draw the scene for the dark theme instead of the light one. */
  dark?: boolean;
}

/** Front slots render larger than back slots (depth). */
const SLOT_SCALE: Record<string, number> = {
  "back-center": 0.72, "back-left": 0.78, "back-right": 0.78,
  "far-left": 0.86, "far-right": 0.86,
  "mid-left": 0.92, "mid-right": 0.92,
  "front-left": 1, "front-right": 1, "front-center": 1.06,
};

const GOLD_LIGHT = "#C6A45A";
const GOLD_DARK = "#D6B76B";

const TONES = {
  light: {
    grass1: "#E4EBD5", grass2: "#CFDFB9", grass3: "#B7CE9D", grass4: "#A2BD88",
    wall: "#E9EDDE", wallShade: "#DCE4CF",
    water: "#B9D8C6", waterDeep: "#9DC6AF", reflection: "#E4CE94",
    cypress: "#3F6B4C", cypress2: "#4E7D59", trunk: "#7A6A45",
  },
  dark: {
    grass1: "#143329", grass2: "#102B23", grass3: "#0C221C", grass4: "#091A15",
    wall: "#0D2820", wallShade: "#0B231C",
    water: "#14382E", waterDeep: "#0F2C24", reflection: "#C6A45A",
    cypress: "#1E4A38", cypress2: "#276049", trunk: "#3A3223",
  },
};

/* ---------------- primitives ---------------- */

/** A watercolour sprig: one stem, paired almond leaves. Decoration only. */
function Sprig({
  x, y, s = 1, flip = false, leaf, leaf2, gold, opacity = 0.9,
}: { x: number; y: number; s?: number; flip?: boolean; leaf: string; leaf2: string; gold: string; opacity?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} opacity={opacity}>
      <path d="M0 0 C -2 -10 -6 -20 -14 -30" stroke={gold} strokeWidth=".8" fill="none" strokeLinecap="round" opacity=".55" />
      {[
        [-3, -8, -1, 9],
        [-5.5, -15, 1, 8],
        [-8.5, -22, -1, 7],
        [-11.5, -28, 1, 5.5],
      ].map(([cx, cy, side, len], i) => (
        <ellipse
          key={i}
          cx={cx + side * len * 0.55}
          cy={cy}
          rx={len}
          ry={len * 0.42}
          fill={i % 2 ? leaf : leaf2}
          transform={`rotate(${side * -28} ${cx} ${cy})`}
          opacity=".85"
        />
      ))}
    </g>
  );
}

/** Soft watercolour leaf mass. */
function Cluster({ x, y, s = 1, leaf, leaf2, opacity = 1 }: { x: number; y: number; s?: number; leaf: string; leaf2: string; opacity?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <ellipse cx="0" cy="1" rx="16" ry="8" fill={leaf} opacity=".42" />
      <ellipse cx="-10" cy="-3" rx="11" ry="6" fill={leaf2} opacity=".46" />
      <ellipse cx="10" cy="-2" rx="12" ry="5.5" fill={leaf} opacity=".38" />
      <ellipse cx="0" cy="-7" rx="10" ry="5" fill={leaf2} opacity=".34" />
      <ellipse cx="-4" cy="-12" rx="7" ry="3.6" fill={leaf} opacity=".28" />
      <path d="M0 4 C -1 -4 -2 -10 -4 -16" stroke={leaf2} strokeWidth=".5" fill="none" opacity=".35" />
    </g>
  );
}

/** Slim cypress: layered emerald mass with a gold hairline trunk. */
function Cypress({
  x, base, h, tone, tone2, trunk, gold, opacity = 1,
}: { x: number; base: number; h: number; tone: string; tone2: string; trunk: string; gold: string; opacity?: number }) {
  const top = base - h;
  const w = h * 0.17;
  return (
    <g opacity={opacity}>
      <path d={`M${x} ${base} L${x} ${top + 6}`} stroke={trunk} strokeWidth="1" opacity=".8" />
      <path
        d={`M${x} ${top} C ${x + w} ${top + h * 0.22} ${x + w * 0.95} ${base - h * 0.22} ${x + w * 0.5} ${base}
            L ${x - w * 0.5} ${base} C ${x - w * 0.95} ${base - h * 0.22} ${x - w} ${top + h * 0.22} ${x} ${top} Z`}
        fill={tone}
        opacity=".9"
      />
      <path
        d={`M${x} ${top + h * 0.12} C ${x + w * 0.5} ${top + h * 0.34} ${x + w * 0.45} ${base - h * 0.28} ${x + w * 0.16} ${base}
            L ${x - w * 0.16} ${base} C ${x - w * 0.45} ${base - h * 0.28} ${x - w * 0.5} ${top + h * 0.34} ${x} ${top + h * 0.12} Z`}
        fill={tone2}
        opacity=".55"
      />
      <path d={`M${x} ${top} L${x} ${base}`} stroke={gold} strokeWidth=".35" opacity=".35" />
    </g>
  );
}

/** Gold trellis arch — the garden's centrepiece. */
function Trellis({ gold, opacity = 0.5 }: { gold: string; opacity?: number }) {
  return (
    <g stroke={gold} fill="none" strokeLinecap="round" opacity={opacity}>
      <path d="M134 194 L134 142 C 134 116 155 100 180 100 C 205 100 226 116 226 142 L226 194" strokeWidth="1.1" />
      <path d="M140 194 L140 143 C 140 120 158 106 180 106 C 202 106 220 120 220 143 L220 194" strokeWidth=".5" />
      {[120, 134, 148, 162, 176].map((yy) => (
        <path key={yy} d={`M134 ${yy} L140 ${yy}`} strokeWidth=".5" />
      ))}
      {[120, 134, 148, 162, 176].map((yy) => (
        <path key={`r${yy}`} d={`M220 ${yy} L226 ${yy}`} strokeWidth=".5" />
      ))}
      <circle cx="180" cy="96" r="2" strokeWidth=".9" />
      <path d="M180 194 L180 100" strokeWidth=".35" opacity=".5" />
    </g>
  );
}

/** Lantern on a hairline post; lit from the full-garden stages. */
function Lantern({ x, y, gold, lit }: { x: number; y: number; gold: string; lit: boolean }) {
  return (
    <g>
      <path d={`M${x} ${y} L${x} ${y - 34}`} stroke={gold} strokeWidth=".8" opacity=".6" />
      <path d={`M${x - 5} ${y - 34} L${x + 5} ${y - 34}`} stroke={gold} strokeWidth=".8" opacity=".6" />
      {lit && <circle cx={x} cy={y - 40} r={10} fill={gold} opacity=".18" />}
      <path
        d={`M${x - 4.5} ${y - 35} L${x + 4.5} ${y - 35} L${x + 3} ${y - 45} L${x - 3} ${y - 45} Z`}
        fill={gold}
        opacity={lit ? 0.95 : 0.4}
      />
      <path d={`M${x - 3} ${y - 38} L${x + 3} ${y - 38}`} stroke={lit ? "#FDF8EC" : gold} strokeWidth=".5" opacity={lit ? 0.7 : 0.4} />
      <path d={`M${x} ${y - 45} L${x} ${y - 48}`} stroke={gold} strokeWidth=".7" opacity=".7" />
      <circle cx={x} cy={y - 49} r={1.3} fill={gold} opacity=".85" />
    </g>
  );
}

/* ---------------- stage layer ---------------- */

function StageLayer({
  stage, p, gold, tones, dark = false,
}: { stage: number; p: SeasonPalette; gold: string; tones: typeof TONES.light; dark?: boolean }) {
  const leaf = p.leaf, leaf2 = p.leaf2;

  return (
    <g>
      {/* far wall with a mihrab silhouette — depth behind everything */}
      {stage >= 4 && (
        <g>
          <path
            d="M0 158 L0 146 L30 146 L30 158 M30 158 L30 140 C 38 134 50 134 58 140 L58 158
               M58 158 L58 146 L118 146 L118 158 M118 158 L118 146 L242 146 L242 158
               M242 158 L242 140 C 250 134 262 134 270 140 L270 158 M270 158 L270 146 L330 146 L330 158
               M330 158 L330 140 C 338 134 350 134 358 140 L358 158 M358 158 L360 158"
            fill={tones.wallShade} opacity=".75"
          />
          <path
            d="M0 146 L30 146 M58 146 L118 146 M242 146 L270 146 M330 146 L358 146"
            stroke={gold} strokeWidth=".5" fill="none" opacity=".35"
          />
          <path
            d="M158 158 L158 150 C 158 142 168 136 180 136 C 192 136 202 142 202 150 L202 158 Z"
            fill={tones.wall} opacity=".8"
          />
          <path
            d="M158 158 L158 150 C 158 142 168 136 180 136 C 192 136 202 142 202 150 L202 158"
            stroke={gold} strokeWidth=".6" fill="none" opacity=".5"
          />
        </g>
      )}
      {/* water: still pool with a gold reflection */}
      {stage >= 5 && (
        <g>
          <ellipse cx={180} cy={204} rx={48} ry={11} fill={tones.water} />
          <ellipse cx={180} cy={204} rx={48} ry={11} stroke={gold} strokeWidth=".6" fill="none" opacity=".55" />
          <ellipse cx={180} cy={204} rx={41} ry={8} fill={tones.waterDeep} opacity=".5" />
          <path d="M146 203 C 158 199 202 199 214 203" stroke={tones.reflection} strokeWidth="1" fill="none" opacity=".6" />
          <path d="M154 207 C 166 209 194 209 206 207" stroke={tones.reflection} strokeWidth=".6" fill="none" opacity=".32" />
          <path d="M170 200 L190 200" stroke={tones.reflection} strokeWidth=".5" fill="none" opacity=".4" />
        </g>
      )}

      {/* cypresses flank the garden once it is full */}
      {stage >= 5 && (
        <g>
          <Cypress x={54} base={192} h={92} tone={tones.cypress} tone2={tones.cypress2} trunk={tones.trunk} gold={gold} />
          <Cypress x={306} base={192} h={92} tone={tones.cypress} tone2={tones.cypress2} trunk={tones.trunk} gold={gold} />
        </g>
      )}
      {stage >= 6 && (
        <g>
          <Cypress x={26} base={196} h={70} tone={tones.cypress} tone2={tones.cypress2} trunk={tones.trunk} gold={gold} opacity={0.9} />
          <Cypress x={334} base={196} h={70} tone={tones.cypress} tone2={tones.cypress2} trunk={tones.trunk} gold={gold} opacity={0.9} />
        </g>
      )}

      {/* trellis + climbing plants */}
      {stage >= 4 && <Trellis gold={gold} opacity={stage >= 6 ? 0.6 : 0.45} />}
      {stage >= 4 && (
        <g>
          <Cluster x={112} y={200} s={0.9} leaf={leaf} leaf2={leaf2} />
          <Cluster x={248} y={200} s={0.9} leaf={leaf} leaf2={leaf2} />
          <Cluster x={152} y={199} s={0.62} leaf={leaf} leaf2={leaf2} />
          <Cluster x={208} y={199} s={0.62} leaf={leaf} leaf2={leaf2} />
          <Sprig x={132} y={198} s={0.7} leaf={leaf} leaf2={leaf2} gold={gold} />
          <Sprig x={228} y={198} s={0.7} flip leaf={leaf} leaf2={leaf2} gold={gold} />
          <Sprig x={130} y={196} s={0.5} leaf={leaf} leaf2={leaf2} gold={gold} />
          {/* climbers on the arch itself */}
          <Sprig x={136} y={150} s={0.45} leaf={leaf} leaf2={leaf2} gold={gold} opacity={0.8} />
          <Sprig x={224} y={150} s={0.45} flip leaf={leaf} leaf2={leaf2} gold={gold} opacity={0.8} />
          <Sprig x={168} y={112} s={0.4} flip leaf={leaf} leaf2={leaf2} gold={gold} opacity={0.7} />
        </g>
      )}

      {/* lanterns */}
      {stage >= 4 && <Lantern x={100} y={196} gold={gold} lit={stage >= 5} />}
      {stage >= 4 && <Lantern x={260} y={196} gold={gold} lit={stage >= 5} />}

      {/* stage 3: a low shrub, no architecture yet */}
      {stage === 3 && (
        <g>
          <ellipse cx={180} cy={204} rx={30} ry={8} fill={tones.grass3} opacity=".85" />
          <Cluster x={162} y={200} s={0.7} leaf={leaf} leaf2={leaf2} />
          <Cluster x={198} y={200} s={0.7} leaf={leaf} leaf2={leaf2} />
          <image href={STAGE_ART[3]} x={180 - 26} y={204 - 54} width={52} height={54} preserveAspectRatio="xMidYMax meet" />
        </g>
      )}

      {/* stage 2: one young plant */}
      {stage === 2 && (
        <g>
          <ellipse cx={180} cy={206} rx={22} ry={6} fill={tones.grass3} opacity=".8" />
          <image href={STAGE_ART[2]} x={180 - 30} y={206 - 62} width={60} height={62} preserveAspectRatio="xMidYMax meet" />
        </g>
      )}

      {/* stage 1: bare soil with a crack and a single shoot */}
      {stage === 1 && (
        <g>
          <ellipse cx={180} cy={206} rx={30} ry={8} fill={tones.grass4} opacity=".7" />
          <ellipse cx={180} cy={206} rx={30} ry={8} stroke={gold} strokeWidth=".45" fill="none" opacity=".3" />
          <path d="M166 203 L172 198 L177 204 L183 199 L189 204 L194 200" stroke={dark ? "#2A2418" : "#8A7752"} strokeWidth="1" fill="none" opacity=".8" strokeLinecap="round" />
          <ellipse cx={163} cy={207} rx={2.6} ry={1.4} fill={tones.wallShade} opacity=".9" />
          <ellipse cx={197} cy={207} rx={2.2} ry={1.2} fill={tones.wallShade} opacity=".85" />
          <path d="M180 204 C 180 199 180 196 180 193" stroke={p.leaf2} strokeWidth="1" fill="none" strokeLinecap="round" />
          <ellipse cx={177} cy={196} rx={3.4} ry={1.6} fill={leaf} transform="rotate(-30 177 196)" />
          <image href={STAGE_ART[1]} x={180 - 24} y={206 - 48} width={48} height={48} preserveAspectRatio="xMidYMax meet" />
        </g>
      )}
    </g>
  );
}

/* ---------------- scene ---------------- */

export function GardenScene({
  stage, season, placements = {}, onSlotTap, placementMode = false,
  selectedFlower = null, className, dark = false,
}: GardenSceneProps) {
  const p = (dark ? SEASON_PALETTE_DARK : SEASON_PALETTE)[season];
  const tones = dark ? TONES.dark : TONES.light;
  const gold = dark ? GOLD_DARK : GOLD_LIGHT;
  const s = Math.min(STAGES.length, Math.max(1, stage));
  const def = STAGES[s - 1];
  const interactive = !!onSlotTap;
  const targeting = placementMode && !!selectedFlower;

  return (
    <svg viewBox="0 0 360 240" className={className ?? "h-auto w-full"} role="img" aria-label={def.en}>
      <defs>
        <linearGradient id="gs-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.skyTop} />
          <stop offset="100%" stopColor={p.skyBottom} />
        </linearGradient>
        <linearGradient id="gs-grass1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={tones.grass1} />
          <stop offset="100%" stopColor={tones.grass2} />
        </linearGradient>
        <linearGradient id="gs-grass2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={tones.grass3} />
          <stop offset="100%" stopColor={tones.grass4} />
        </linearGradient>
        <radialGradient id="gs-glow" cx="50%" cy="14%" r="64%">
          <stop offset="0%" stopColor={dark ? "#12352A" : "#FFFDF6"} stopOpacity=".9" />
          <stop offset="100%" stopColor={dark ? "#12352A" : "#FFFDF6"} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="gs-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={gold} stopOpacity=".28" />
          <stop offset="100%" stopColor={gold} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* sky */}
      <rect width="360" height="240" fill="url(#gs-sky)" />
      <rect width="360" height="240" fill="url(#gs-glow)" />

      {/* sun / moon: gold hairline disc with a soft halo */}
      <circle cx={300} cy={44} r={30} fill="url(#gs-sun)" />
      <circle cx={300} cy={44} r={12} fill={gold} opacity={dark ? 0.1 : 0.12} />
      <circle cx={300} cy={44} r={12} stroke={gold} strokeWidth=".8" fill="none" opacity=".7" />
      <circle cx={300} cy={44} r={19} stroke={gold} strokeWidth=".35" fill="none" opacity=".3" />
      <circle cx={300} cy={44} r={26} stroke={gold} strokeWidth=".3" fill="none" opacity=".16" />

      {/* grass bands with gold hairlines */}
      <path d="M0 158 Q 90 153 180 156 T 360 154 L360 240 L0 240 Z" fill="url(#gs-grass1)" />
      <path d="M0 158 Q 90 153 180 156 T 360 154" stroke={gold} strokeWidth=".8" fill="none" opacity=".55" />
      <path d="M0 186 Q 120 180 240 184 T 360 182 L360 240 L0 240 Z" fill="url(#gs-grass2)" opacity=".9" />
      <path d="M0 186 Q 120 180 240 184 T 360 182" stroke={gold} strokeWidth=".4" fill="none" opacity=".3" />
      <path d="M0 214 Q 130 209 250 212 T 360 210 L360 240 L0 240 Z" fill={tones.grass4} opacity=".45" />

      <StageLayer stage={s} p={p} gold={gold} tones={tones} dark={dark} />

      {/* foreground plants at the edges for depth */}
      <g opacity={dark ? 0.85 : 0.9}>
        <Sprig x={16} y={236} s={0.95} leaf={p.leaf} leaf2={p.leaf2} gold={gold} />
        <Sprig x={344} y={236} s={0.95} flip leaf={p.leaf} leaf2={p.leaf2} gold={gold} />
        <Sprig x={44} y={240} s={0.6} flip leaf={p.leaf2} leaf2={p.leaf} gold={gold} opacity={0.8} />
        <Sprig x={318} y={240} s={0.6} leaf={p.leaf2} leaf2={p.leaf} gold={gold} opacity={0.8} />
        {[92, 112, 244, 264].map((gx) => (
          <path key={gx} d={`M${gx} 234 C ${gx - 3} 226 ${gx - 4} 220 ${gx - 1} 214`} stroke={p.leaf2} strokeWidth=".7" fill="none" opacity=".45" />
        ))}
      </g>

      {GARDEN_SLOTS.map((slot) => {
        const fid = placements[slot.id] ?? null;
        const art = fid ? FLOWER_ART[fid] : undefined;
        const here = fid === selectedFlower;
        const scale = SLOT_SCALE[slot.id] ?? 1;
        const h = 62 * scale;
        const w = 46 * scale;
        return (
          <g
            key={slot.id}
            onClick={interactive ? () => onSlotTap!(slot.id) : undefined}
            style={interactive ? { cursor: "pointer" } : undefined}
          >
            {targeting && !fid && (
              <circle cx={slot.x} cy={slot.y - 6} r={12} fill="none" stroke={gold} strokeWidth="1.4" strokeDasharray="3 3" opacity=".85" />
            )}
            {targeting && here && <circle cx={slot.x} cy={slot.y - 8} r={16} fill={gold} opacity={0.18} />}
            {art && (
              <image
                href={art.tile}
                x={slot.x - w / 2}
                y={slot.y - h + 6}
                width={w}
                height={h}
                preserveAspectRatio="xMidYMax meet"
              />
            )}
            {/* Always-on tap target so empty spots are clickable in placement mode too */}
            {interactive && <circle cx={slot.x} cy={slot.y} r={17} fill="transparent" />}
          </g>
        );
      })}
    </svg>
  );
}
