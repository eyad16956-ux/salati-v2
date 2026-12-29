// The garden card is a painted plate with live overlays on top.
//
// Background: one painted scene per growth stage (light; the dark set is the
// same layout as a second image per stage). Everything that used to be drawn in
// code — sky, sun, grass, wall, trellis, cypresses, lanterns, pond — now lives
// in the painting.
//
// Overlays that stay live: the ten flower slots with the approved plates, the
// placement/removal interaction, and the state markers the garden reads from
// the prayer log (a watered day, a missed fard, consecutive days).
import { GARDEN_SLOTS, STAGES, type Season } from "@/lib/garden-core";
import { FLOWER_ART, sceneArt } from "@/lib/flower-art";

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
  /** How the day is going: a full day waters the garden, a partial one leaves a dry leaf. */
  dayState?: "full" | "partial" | "none";
  /** Consecutive full days — the garden thickens with consistency. */
  streak?: number;
  /** How many recent days were missed, drawn as dry leaves on the ground. */
  missedLeaves?: number;
}

/** Front slots render larger than back slots (depth). */
const SLOT_SCALE: Record<string, number> = {
  "back-center": 0.72, "back-left": 0.78, "back-right": 0.78,
  "far-left": 0.86, "far-right": 0.86,
  "mid-left": 0.92, "mid-right": 0.92,
  "front-left": 1, "front-right": 1, "front-center": 1.06,
};

// The paintings share one lawn: its far edge sits at about 65% of the height and
// the foreground shrubs start near the bottom. Slot rows are mapped onto that
// band so every flower stands on the painted ground, in front of the trellis.
const SLOT_Y_TOP = 176; // old back row (y 178) lands here
const SLOT_Y_BOTTOM = 209; // old front row (y 233) lands here
const OLD_TOP = 178;
const OLD_BOTTOM = 233;

function slotY(y: number): number {
  const t = (y - OLD_TOP) / (OLD_BOTTOM - OLD_TOP);
  return SLOT_Y_TOP + t * (SLOT_Y_BOTTOM - SLOT_Y_TOP);
}

/** A dry leaf lying on the ground, with its own small shadow so it reads on paint. */
function GroundLeaf({ x, y, rot = 0, s = 1 }: { x: number; y: number; rot?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <ellipse cx="-4" cy="2.6" rx="9" ry="2.4" fill="#0B513B" opacity=".2" />
      <path d="M0 0 L-3.5 2.5" stroke="#9C6E1C" strokeWidth=".8" strokeLinecap="round" />
      <path d="M0 0 C 5 -6 12 -6 16 -2 C 12 3 5 4 0 0 Z" fill="#D8A63C" />
      <path d="M1 -0.4 L14 -2.4" stroke="#A9761F" strokeWidth=".6" fill="none" opacity=".8" />
    </g>
  );
}

/** Watered day: a soft wash over the lawn with a few dew glints. No shape, no rim. */
function WaterSheen({ dark }: { dark: boolean }) {
  return (
    <g>
      <rect x={0} y={170} width={360} height={48} fill="url(#gs-wash)" opacity={dark ? ".5" : ".85"} />
      {[
        [126, 202], [186, 196], [242, 204],
      ].map(([dx, dy], i) => (
        <g key={i}>
          <circle cx={dx} cy={dy} r={1.15} fill="#FFFFFF" opacity={dark ? ".28" : ".5"} />
          <circle cx={dx + 0.4} cy={dy - 0.4} r={0.5} fill="#FFFFFF" opacity={dark ? ".4" : ".7"} />
        </g>
      ))}
    </g>
  );
}

/** Consistency: extra growth the garden puts on for consecutive full days. */
function StreakGrowth({ streak, stage, dark }: { streak: number; stage: number; dark: boolean }) {
  if (streak < 3) return null;
  const leaf = dark ? "#4E7350" : "#6A8850";
  const leaf2 = dark ? "#3E5C42" : "#7E9B60";
  const tuft = (x: number, y: number, s: number, key: string) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${s})`} opacity=".95">
      <path d="M0 0 C -1 -6 -3 -11 -6 -15" stroke={leaf2} strokeWidth=".7" fill="none" />
      <ellipse cx="-5.5" cy="-10" rx="5" ry="2.2" fill={leaf} transform="rotate(-34 -5.5 -10)" />
      <ellipse cx="-1.5" cy="-8" rx="4.4" ry="2" fill={leaf2} transform="rotate(26 -1.5 -8)" />
      <ellipse cx="-6" cy="-15" rx="3.6" ry="1.7" fill={leaf} transform="rotate(-52 -6 -15)" />
    </g>
  );
  return (
    <g>
      {tuft(96, 208, 1, "a")}
      {tuft(264, 208, 1, "b")}
      {streak >= 7 && tuft(72, 212, 1.15, "c")}
      {streak >= 7 && tuft(288, 212, 1.15, "d")}
      {streak >= 7 && stage >= 4 && (
        <g>
          {tuft(140, 150, 1.05, "e")}
          {tuft(220, 150, 1.05, "f")}
        </g>
      )}
      {streak >= 14 && stage >= 4 && (
        <g>
          {tuft(146, 110, 0.95, "g")}
          {tuft(214, 110, 0.95, "h")}
        </g>
      )}
    </g>
  );
}

export function GardenScene({
  stage, season, placements = {}, onSlotTap, placementMode = false,
  selectedFlower = null, className, dark = false,
  dayState = "none", streak = 0, missedLeaves = 0,
}: GardenSceneProps) {
  const s = Math.min(STAGES.length, Math.max(1, stage));
  const def = STAGES[s - 1];
  const bg = sceneArt(s, dark);
  const interactive = !!onSlotTap;
  const targeting = placementMode && !!selectedFlower;
  const gold = dark ? "#D6B76B" : "#C6A45A";

  return (
    <svg
      viewBox="0 0 360 240"
      className={className ?? "h-auto w-full"}
      role="img"
      aria-label={def.en}
      data-season={season}
    >
      <defs>
        <linearGradient id="gs-wash" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={dark ? "#2E7D5F" : "#F4F8E8"} stopOpacity="0" />
          <stop offset="45%" stopColor={dark ? "#2E7D5F" : "#F4F8E8"} stopOpacity={dark ? ".16" : ".55"} />
          <stop offset="100%" stopColor={dark ? "#2E7D5F" : "#F4F8E8"} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* painted plate for this stage and theme */}
      {bg ? (
        <image href={bg} x={0} y={0} width={360} height={240} preserveAspectRatio="xMidYMid slice" />
      ) : (
        <rect width="360" height="240" fill={dark ? "#0A211B" : "#F8F2E5"} />
      )}

      {/* the day: a full day waters the lawn, a missed fard leaves a dry leaf */}
      {dayState === "full" && <WaterSheen dark={dark} />}
      <StreakGrowth streak={streak} stage={s} dark={dark} />
      {missedLeaves > 0 && <GroundLeaf x={262} y={197} rot={-10} />}
      {missedLeaves > 1 && <GroundLeaf x={312} y={208} rot={12} s={0.95} />}
      {missedLeaves > 2 && <GroundLeaf x={214} y={212} rot={-16} s={0.9} />}

      {GARDEN_SLOTS.map((slot) => {
        const fid = placements[slot.id] ?? null;
        const art = fid ? FLOWER_ART[fid] : undefined;
        const here = fid === selectedFlower;
        const scale = SLOT_SCALE[slot.id] ?? 1;
        const h = 62 * scale;
        const w = 46 * scale;
        const y = slotY(slot.y);
        return (
          <g
            key={slot.id}
            onClick={interactive ? () => onSlotTap!(slot.id) : undefined}
            style={interactive ? { cursor: "pointer" } : undefined}
          >
            {targeting && !fid && (
              <circle cx={slot.x} cy={y - 6} r={12} fill="none" stroke={gold} strokeWidth="1.4" strokeDasharray="3 3" opacity=".85" />
            )}
            {targeting && here && <circle cx={slot.x} cy={y - 8} r={16} fill={gold} opacity={0.18} />}
            {art && (
              <image
                href={art.tile}
                x={slot.x - w / 2}
                y={y - h + 6}
                width={w}
                height={h}
                preserveAspectRatio="xMidYMax meet"
              />
            )}
            {/* Always-on tap target so empty spots are clickable in placement mode too */}
            {interactive && <circle cx={slot.x} cy={y} r={17} fill="transparent" />}
          </g>
        );
      })}
    </svg>
  );
}
