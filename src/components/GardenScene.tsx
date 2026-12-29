// SSR-safe SVG garden scene. Pure presentation — season/stage come in as props
// (computed client-side by the parent); no browser APIs at module or render scope.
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

/** A watercolour sprig: one stem, paired almond leaves. Decoration only. */
function Sprig({
  x, y, s = 1, flip = false, leaf, leaf2, gold,
}: { x: number; y: number; s?: number; flip?: boolean; leaf: string; leaf2: string; gold: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} opacity=".9">
      <path d="M0 0 C -2 -10 -6 -20 -14 -30" stroke={gold} strokeWidth=".9" fill="none" strokeLinecap="round" opacity=".7" />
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

/** Gold trellis arch — the garden's structure once it matures. */
function Trellis({ gold, opacity = 0.5 }: { gold: string; opacity?: number }) {
  return (
    <g stroke={gold} fill="none" strokeLinecap="round" opacity={opacity}>
      <path d="M134 198 L134 146 C 134 120 155 104 180 104 C 205 104 226 120 226 146 L226 198" strokeWidth="1.1" />
      <path d="M140 198 L140 147 C 140 124 158 110 180 110 C 202 110 220 124 220 147 L220 198" strokeWidth=".5" />
      {[124, 138, 152, 166, 180].map((yy) => (
        <path key={yy} d={`M134 ${yy} L140 ${yy}`} strokeWidth=".5" />
      ))}
      {[124, 138, 152, 166, 180].map((yy) => (
        <path key={`r${yy}`} d={`M220 ${yy} L226 ${yy}`} strokeWidth=".5" />
      ))}
      <circle cx="180" cy="100" r="2" strokeWidth=".9" />
    </g>
  );
}

/** Soft watercolour leaf cluster, used to suggest growth without cartoon shapes. */
function Cluster({ x, y, s = 1, leaf, leaf2 }: { x: number; y: number; s?: number; leaf: string; leaf2: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="1" rx="16" ry="8" fill={leaf} opacity=".4" />
      <ellipse cx="-10" cy="-3" rx="11" ry="6" fill={leaf2} opacity=".45" />
      <ellipse cx="10" cy="-2" rx="12" ry="5.5" fill={leaf} opacity=".38" />
      <ellipse cx="0" cy="-7" rx="10" ry="5" fill={leaf2} opacity=".34" />
      <ellipse cx="-4" cy="-12" rx="7" ry="3.6" fill={leaf} opacity=".28" />
      <path d="M0 4 C -1 -4 -2 -10 -4 -16" stroke={leaf2} strokeWidth=".5" fill="none" opacity=".35" />
    </g>
  );
}

function StageLayer({ stage, p, gold, dark = false }: { stage: number; p: SeasonPalette; gold: string; dark?: boolean }) {
  const leaf = p.leaf, leaf2 = p.leaf2;
  return (
    <g>
      {/* stage 4+: the garden has structure — a gold trellis and soft leaf mass */}
      {stage >= 4 && <Trellis gold={gold} opacity={stage >= 6 ? 0.55 : 0.4} />}
      {stage >= 4 && (
        <g>
          <Cluster x={112} y={200} s={0.9} leaf={leaf} leaf2={leaf2} />
          <Cluster x={248} y={200} s={0.9} leaf={leaf} leaf2={leaf2} />
          {/* foliage growing through the arch so it reads as a rose arch, not a doorway */}
          <Cluster x={152} y={199} s={0.62} leaf={leaf} leaf2={leaf2} />
          <Cluster x={208} y={199} s={0.62} leaf={leaf} leaf2={leaf2} />
          <Sprig x={132} y={198} s={0.7} leaf={leaf} leaf2={leaf2} gold={gold} />
          <Sprig x={228} y={198} s={0.7} flip leaf={leaf} leaf2={leaf2} gold={gold} />
          <Sprig x={130} y={196} s={0.55} leaf={leaf} leaf2={leaf2} gold={gold} />
        </g>
      )}
      {stage >= 5 && (
        <g>
          <Cluster x={88} y={212} s={1.05} leaf={leaf} leaf2={leaf2} />
          <Cluster x={272} y={212} s={1.05} leaf={leaf} leaf2={leaf2} />
          <Sprig x={40} y={214} s={0.9} leaf={leaf} leaf2={leaf2} gold={gold} />
          <Sprig x={320} y={214} s={0.9} flip leaf={leaf} leaf2={leaf2} gold={gold} />
        </g>
      )}
      {stage >= 6 && (
        <g>
          {/* still pond drawn as a gold hairline oval, not a blue puddle */}
          <ellipse cx={58} cy={206} rx={24} ry={8} fill={p.groundDeep} opacity=".55" />
          <ellipse cx={58} cy={206} rx={24} ry={8} stroke={gold} strokeWidth=".7" fill="none" opacity=".55" />
          <Sprig x={44} y={206} s={0.6} leaf={leaf} leaf2={leaf2} gold={gold} />
          <Sprig x={74} y={206} s={0.55} flip leaf={leaf} leaf2={leaf2} gold={gold} />
          {/* lanterns: small gold discs on hairline stems */}
          <path d="M96 208 L96 190" stroke={gold} strokeWidth=".7" opacity=".5" />
          <circle cx={96} cy={187} r={2.6} fill={gold} opacity={dark ? 0.75 : 0.85} />
          <path d="M264 208 L264 190" stroke={gold} strokeWidth=".7" opacity=".5" />
          <circle cx={264} cy={187} r={2.6} fill={gold} opacity={dark ? 0.75 : 0.85} />
        </g>
      )}

      {/* stages 1-3: the approved growth plates, standing on a soft soil mound */}
      {stage <= 3 && (
        <g>
          <ellipse cx={180} cy={208} rx={26} ry={7} fill={p.groundDeep} opacity=".85" />
          <ellipse cx={180} cy={208} rx={26} ry={7} stroke={gold} strokeWidth=".5" fill="none" opacity=".35" />
        </g>
      )}
      {stage === 1 && <image href={STAGE_ART[1]} x={180 - 26} y={208 - 52} width={52} height={52} preserveAspectRatio="xMidYMax meet" />}
      {stage === 2 && <image href={STAGE_ART[2]} x={180 - 32} y={208 - 66} width={64} height={66} preserveAspectRatio="xMidYMax meet" />}
      {stage === 3 && <image href={STAGE_ART[3]} x={180 - 34} y={208 - 72} width={68} height={72} preserveAspectRatio="xMidYMax meet" />}
      {stage === 3 && (
        <g>
          <Sprig x={128} y={210} s={0.55} leaf={leaf} leaf2={leaf2} gold={gold} />
          <Sprig x={232} y={210} s={0.55} flip leaf={leaf} leaf2={leaf2} gold={gold} />
        </g>
      )}
    </g>
  );
}

export function GardenScene({
  stage, season, placements = {}, onSlotTap, placementMode = false,
  selectedFlower = null, className, dark = false,
}: GardenSceneProps) {
  const p = (dark ? SEASON_PALETTE_DARK : SEASON_PALETTE)[season];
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
        <linearGradient id="gs-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.ground} />
          <stop offset="100%" stopColor={p.groundDeep} />
        </linearGradient>
        <radialGradient id="gs-glow" cx="50%" cy="16%" r="62%">
          <stop offset="0%" stopColor={dark ? "#12352A" : "#FFFDF6"} stopOpacity=".85" />
          <stop offset="100%" stopColor={dark ? "#12352A" : "#FFFDF6"} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* ivory sky with a soft wash of light */}
      <rect width="360" height="240" fill="url(#gs-sky)" />
      <rect width="360" height="240" fill="url(#gs-glow)" />

      {/* gold sun: hairline rings, no flat disc */}
      <circle cx={300} cy={44} r={13} fill={p.accent} opacity=".16" />
      <circle cx={300} cy={44} r={13} stroke={gold} strokeWidth=".8" fill="none" opacity=".55" />
      <circle cx={300} cy={44} r={24} stroke={gold} strokeWidth=".4" fill="none" opacity=".25" />

      {/* ground: soft beige with a gold hairline horizon */}
      <path d="M0 180 Q 90 172 180 176 T 360 174 L360 240 L0 240 Z" fill="url(#gs-ground)" />
      <path d="M0 180 Q 90 172 180 176 T 360 174" stroke={gold} strokeWidth=".8" fill="none" opacity=".5" />
      <path d="M0 214 Q 120 204 240 210 T 360 208 L360 240 L0 240 Z" fill={p.groundDeep} opacity=".45" />
      {[24, 46, 68, 300, 322, 344].map((gx) => (
        <path key={gx} d={`M${gx} 184 C ${gx - 2} 178 ${gx - 3} 174 ${gx - 1} 170`} stroke={p.leaf2} strokeWidth=".6" fill="none" opacity=".4" />
      ))}

      <StageLayer stage={s} p={p} gold={gold} dark={dark} />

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
