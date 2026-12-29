// SSR-safe SVG garden scene. Pure presentation — season/stage come in as props
// (computed client-side by the parent); no browser APIs at module or render scope.
import {
  FLOWERS, GARDEN_SLOTS, SEASON_PALETTE, SEASON_PALETTE_DARK, STAGES,
  type FlowerDef, type Season, type SeasonPalette,
} from "@/lib/garden-core";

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
  "back-center": 0.65, "back-left": 0.7, "back-right": 0.7,
  "far-left": 0.8, "far-right": 0.8,
  "mid-left": 0.85, "mid-right": 0.85,
  "front-left": 1, "front-right": 1, "front-center": 1,
};

function FlowerGlyph({ def, x, y, s = 1 }: { def: FlowerDef; x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="garden-sway">
        <path d="M0 13 C 0 8 0 4 0 0" stroke="#5f8f4a" strokeWidth={1.6} fill="none" strokeLinecap="round" />
        <ellipse cx={-3.5} cy={9} rx={3.2} ry={1.5} fill="#5f8f4a" transform="rotate(-25 -3.5 9)" />
        {Array.from({ length: def.petals }, (_, i) => (i * 360) / def.petals).map((a) => (
          <ellipse
            key={a} cx={0} cy={-6.5} rx={3.6} ry={6.2}
            fill={def.petal} stroke={def.petalDeep} strokeWidth={0.5}
            transform={`rotate(${a})`}
          />
        ))}
        <circle r={3} fill={def.center} stroke={def.petalDeep} strokeWidth={0.4} />
      </g>
    </g>
  );
}

function TreeGlyph({ x, y, s = 1, leaf, leaf2 }: { x: number; y: number; s?: number; leaf: string; leaf2: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-2.5 0 C -2 -10 -1.5 -18 -1 -24 L1 -24 C 1.5 -18 2 -10 2.5 0 Z" fill="#8a6642" />
      <circle cy={-32} r={12} fill={leaf} />
      <circle cx={-9} cy={-26} r={8.5} fill={leaf2} />
      <circle cx={9} cy={-26} r={8.5} fill={leaf2} />
      <circle cy={-38} r={8} fill={leaf} opacity={0.95} />
    </g>
  );
}

function StageLayer({ stage, p, dark = false }: { stage: number; p: SeasonPalette; dark?: boolean }) {
  const leaf = p.leaf, leaf2 = p.leaf2;
  const trunk = dark ? "#5F4A34" : "#8a6642";
  const stemCol = dark ? "#3F5F3E" : "#5f8f4a";
  const cloud = dark ? "#2E3B33" : "#ffffff";
  const pondFill = dark ? "#2A4149" : "#bcd9e8";
  const pondEdge = dark ? "#35525C" : "#9cc2d6";
  const bird = dark ? "#8B9A92" : "#5a6b5f";
  const arch = dark ? "#8A7245" : "#c9a86b";
  return (
    <g>
      {stage >= 6 && (
        <g>
          {/* garden arch */}
          <path d="M150 204 L150 186 Q 180 172 210 186 L210 204" stroke={arch} strokeWidth={3} fill="none" strokeLinecap="round" />
          {/* birds */}
          <path d="M58 48 q 5 -5 10 0 q 5 -5 10 0" stroke={bird} strokeWidth={1.6} fill="none" strokeLinecap="round" />
          <path d="M92 38 q 4 -4 8 0 q 4 -4 8 0" stroke={bird} strokeWidth={1.4} fill="none" strokeLinecap="round" />
          {/* pond */}
          <ellipse cx={52} cy={198} rx={22} ry={9} fill={pondFill} stroke={pondEdge} strokeWidth={1.5} />
          <ellipse cx={58} cy={200} rx={6} ry={2.6} fill={leaf} />
          <ellipse cx={44} cy={196} rx={4.5} ry={2} fill={leaf} />
          {/* lanterns */}
          <path d="M98 176 L98 164" stroke={trunk} strokeWidth={2} strokeLinecap="round" />
          <circle cx={98} cy={161} r={3.6} fill="#f7d154" opacity={0.9} />
          <path d="M262 176 L262 164" stroke={trunk} strokeWidth={2} strokeLinecap="round" />
          <circle cx={262} cy={161} r={3.6} fill="#f7d154" opacity={0.9} />
        </g>
      )}
      {stage >= 4 && (
        <g>
          {/* butterflies */}
          <ellipse cx={132} cy={126} rx={3} ry={5} fill={p.accent} transform="rotate(25 132 126)" />
          <ellipse cx={137} cy={126} rx={3} ry={5} fill={p.accent} transform="rotate(-25 137 126)" />
          <ellipse cx={238} cy={94} rx={2.6} ry={4.4} fill={p.accent} opacity={0.9} transform="rotate(25 238 94)" />
          <ellipse cx={242} cy={94} rx={2.6} ry={4.4} fill={p.accent} opacity={0.9} transform="rotate(-25 242 94)" />
          <TreeGlyph x={112} y={214} s={0.72} leaf={leaf} leaf2={leaf2} />
          <TreeGlyph x={248} y={214} s={0.72} leaf={leaf} leaf2={leaf2} />
          <ellipse cx={62} cy={212} rx={13} ry={7.5} fill={leaf2} />
          <ellipse cx={298} cy={212} rx={13} ry={7.5} fill={leaf2} />
        </g>
      )}
      {stage >= 5 && (
        <g>
          <TreeGlyph x={180} y={212} s={1.02} leaf={leaf} leaf2={leaf2} />
          {/* stepping-stone path */}
          <ellipse cx={168} cy={232} rx={7} ry={3.4} fill={p.groundDeep} opacity={0.75} />
          <ellipse cx={182} cy={222} rx={7} ry={3.4} fill={p.groundDeep} opacity={0.75} />
          <ellipse cx={176} cy={212} rx={6.5} ry={3.2} fill={p.groundDeep} opacity={0.75} />
          <ellipse cx={186} cy={203} rx={6} ry={3} fill={p.groundDeep} opacity={0.75} />
        </g>
      )}
      {stage === 1 && (
        <g>
          <ellipse cx={180} cy={217} rx={20} ry={6} fill={p.groundDeep} opacity={0.7} />
          <ellipse cx={180} cy={213} rx={9} ry={4.5} fill={dark ? "#4A3A28" : "#7a5b3e"} />
          <circle cx={180} cy={209} r={2.6} fill={dark ? "#8A7A4E" : "#ead9a6"} />
        </g>
      )}
      {stage === 2 && (
        <g>
          <ellipse cx={180} cy={217} rx={20} ry={6} fill={p.groundDeep} opacity={0.7} />
          <path d="M180 213 C 180 206 180 202 180 197" stroke={stemCol} strokeWidth={2.4} fill="none" strokeLinecap="round" />
          <ellipse cx={173.5} cy={202} rx={6.5} ry={2.8} fill={leaf} transform="rotate(-28 173.5 202)" />
          <ellipse cx={186.5} cy={202} rx={6.5} ry={2.8} fill={leaf2} transform="rotate(28 186.5 202)" />
        </g>
      )}
      {stage === 3 && (
        <g>
          <ellipse cx={180} cy={217} rx={20} ry={6} fill={p.groundDeep} opacity={0.7} />
          <path d="M180 213 C 180 204 180 198 180 192" stroke={stemCol} strokeWidth={2.6} fill="none" strokeLinecap="round" />
          <ellipse cx={172} cy={206} rx={7} ry={3} fill={leaf} transform="rotate(-30 172 206)" />
          <ellipse cx={188} cy={206} rx={7} ry={3} fill={leaf2} transform="rotate(30 188 206)" />
          <ellipse cx={172.5} cy={198} rx={6} ry={2.6} fill={leaf2} transform="rotate(-26 172.5 198)" />
          <ellipse cx={187.5} cy={198} rx={6} ry={2.6} fill={leaf} transform="rotate(26 187.5 198)" />
          <circle cx={180} cy={190} r={2.8} fill={p.accent} />
          <circle cx={160} cy={212} r={1.8} fill={p.accent} />
          <circle cx={200} cy={212} r={1.8} fill={p.accent} />
        </g>
      )}
      {stage >= 3 && (
        <g>
          <ellipse cx={70} cy={46} rx={22} ry={8} fill={cloud} opacity={dark ? 0.45 : 0.75} />
          <ellipse cx={88} cy={42} rx={16} ry={7} fill={cloud} opacity={dark ? 0.45 : 0.75} />
          <ellipse cx={252} cy={62} rx={18} ry={7} fill={cloud} opacity={dark ? 0.38 : 0.65} />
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
  const s = Math.min(STAGES.length, Math.max(1, stage));
  const def = STAGES[s - 1];
  const interactive = !!onSlotTap;
  const targeting = placementMode && !!selectedFlower;
  return (
    <svg viewBox="0 0 360 240" className={className ?? "h-auto w-full"} role="img" aria-label={def.en}>
      <defs>
        <linearGradient id="garden-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.skyTop} />
          <stop offset="100%" stopColor={p.skyBottom} />
        </linearGradient>
      </defs>
      <rect width="360" height="240" fill="url(#garden-sky)" />
      <circle cx={316} cy={40} r={19} fill={dark ? "#E8CE86" : "#f7d154"} opacity={dark ? 0.1 : 0.25} />
      <circle cx={316} cy={40} r={13} fill={dark ? "#E8CE86" : "#f7d154"} opacity={dark ? 0.42 : 0.9} />
      <rect y={172} width="360" height="68" fill={p.ground} />
      <rect y={198} width="360" height="42" fill={p.groundDeep} />
      <StageLayer stage={s} p={p} dark={dark} />
      {GARDEN_SLOTS.map((slot) => {
        const fid = placements[slot.id] ?? null;
        const fdef = fid ? FLOWERS.find((f) => f.id === fid) : undefined;
        const here = fid === selectedFlower;
        return (
          <g
            key={slot.id}
            onClick={interactive ? () => onSlotTap!(slot.id) : undefined}
            style={interactive ? { cursor: "pointer" } : undefined}
          >
            {targeting && !fid && (
              <circle cx={slot.x} cy={slot.y} r={11} fill="none" stroke={p.accent} strokeWidth={1.6} strokeDasharray="3 3" />
            )}
            {targeting && here && <circle cx={slot.x} cy={slot.y} r={13} fill={p.accent} opacity={0.25} />}
            {fdef && <FlowerGlyph def={fdef} x={slot.x} y={slot.y} s={SLOT_SCALE[slot.id] ?? 1} />}
            {/* Always-on tap target so empty spots are clickable in placement mode too */}
            {interactive && <circle cx={slot.x} cy={slot.y} r={17} fill="transparent" />}
          </g>
        );
      })}
    </svg>
  );
}
