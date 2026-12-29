// Pure garden logic — no browser APIs, no network. Imported by garden.ts (persistence/sync) and tests.
import type { PrayerLog } from "./storage";
import { PRAYER_NAMES, todayKey } from "./prayer";

/* ================= Types ================= */

export interface GardenEvent {
  id: string; // stable id — guarantees no duplicate events on retries/merges
  type: "created" | "stage" | "flower" | "customized";
  at: string; // ISO
  ref?: string; // stage number (as string) or flower id
}

export interface GardenState {
  createdAt: string;
  stage: number; // persisted maximum stage — never regresses
  bestPoints: number;
  flowers: string[]; // unlocked flower ids — never removed
  placements: Record<string, string | null>; // slot id -> flower id | null
  events: GardenEvent[];
  lastVisit: string;
}

/* ================= Growth rules (centralized — adjust here) ================= */

export const POINTS_PER_PRAYER = 1;
export const FULL_DAY_BONUS = 2;

export interface StageDef {
  id: number;
  ar: string;
  en: string;
  threshold: number;
  descAr: string;
  descEn: string;
}

export const STAGES: StageDef[] = [
  { id: 1, ar: "البذرة", en: "Seed", threshold: 0, descAr: "بداية رحلتك — بذرة صغيرة تنتظر أول صلاة", descEn: "The start of your journey — a small seed awaits" },
  { id: 2, ar: "البرعم", en: "Sprout", threshold: 3, descAr: "أول ورقة خضراء ظهرت في حديقتك", descEn: "Your first green leaf has appeared" },
  { id: 3, ar: "الشتلة", en: "Seedling", threshold: 12, descAr: "نبتة تنمو مع أول أزهار صغيرة", descEn: "A growing plant with its first tiny flowers" },
  { id: 4, ar: "الشجرة", en: "Tree", threshold: 30, descAr: "شجرة واضحة تحيط بها نباتات صغيرة", descEn: "A young tree surrounded by plants" },
  { id: 5, ar: "حديقة نامية", en: "Growing Garden", threshold: 60, descAr: "أشجار وأزهار وممرات صغيرة", descEn: "Trees, flowers and small pathways" },
  { id: 6, ar: "حديقة مزهرة", en: "Flourishing Garden", threshold: 120, descAr: "حديقة غنية بالتفاصيل والزينة", descEn: "A rich, detailed garden full of life" },
];

export function growthPoints(log: PrayerLog): number {
  let pts = 0;
  for (const day of Object.values(log || {})) {
    if (!day) continue;
    let done = 0;
    for (const p of PRAYER_NAMES) if (day[p]) { done++; pts += POINTS_PER_PRAYER; }
    if (done === PRAYER_NAMES.length) pts += FULL_DAY_BONUS;
  }
  return pts;
}

export function stageFromPoints(points: number): number {
  let stage = 1;
  for (const s of STAGES) if (points >= s.threshold) stage = s.id;
  return stage;
}

export function stageProgress(points: number): { stage: number; pct: number; next?: StageDef } {
  const stage = stageFromPoints(points);
  const cur = STAGES[stage - 1];
  const next = STAGES[stage] as StageDef | undefined;
  const pct = next
    ? Math.min(1, Math.max(0, (points - cur.threshold) / (next.threshold - cur.threshold)))
    : 1;
  return { stage, pct, next };
}

/* ================= The garden reflects the day ================= */
// Pure readings of the existing prayer log. Nothing here invents data: a day
// the log does not hold is "none", a day with some fard is "partial".

export type DayState = "full" | "partial" | "none";

/** full = all five fard recorded, partial = some but not all, none = nothing recorded. */
export function dayState(day: Partial<Record<string, boolean>> | undefined): DayState {
  if (!day) return "none";
  let done = 0;
  for (const p of PRAYER_NAMES) if (day[p]) done++;
  if (done === 0) return "none";
  return done === PRAYER_NAMES.length ? "full" : "partial";
}

/**
 * Consecutive full days ending today. A day still in progress does not break the
 * streak — counting starts yesterday until today is complete.
 */
export function streakDays(log: PrayerLog, now = new Date()): number {
  const start = new Date(now);
  if (dayState(log[todayKey(start)]) !== "full") start.setDate(start.getDate() - 1);
  let streak = 0;
  for (let i = 0; i < 400; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() - i);
    if (dayState(log[todayKey(d)]) === "full") streak++;
    else break;
  }
  return streak;
}

/** The last `count` days, oldest first, ending today. */
export function recentDays(log: PrayerLog, count = 7, now = new Date()): { key: string; state: DayState }[] {
  const out: { key: string; state: DayState }[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = todayKey(d);
    out.push({ key, state: dayState(log[key]) });
  }
  return out;
}

export interface YearDay {
  day: number;
  key: string;
  state: DayState | "future";
}

export interface YearMonth {
  month: number; // 0-11
  days: YearDay[];
}

/** Every day of a Gregorian year, read from the log. Days after today are "future". */
export function yearGarden(log: PrayerLog, year: number, now = new Date()): YearMonth[] {
  const today = todayKey(now);
  const out: YearMonth[] = [];
  for (let m = 0; m < 12; m++) {
    const count = new Date(year, m + 1, 0).getDate();
    const days: YearDay[] = [];
    for (let d = 1; d <= count; d++) {
      const key = todayKey(new Date(year, m, d));
      days.push({ day: d, key, state: key > today ? "future" : dayState(log[key]) });
    }
    out.push({ month: m, days });
  }
  return out;
}

/* ================= Flowers ================= */

export interface FlowerDef {
  id: string;
  ar: string;
  en: string;
  unlockStage: number;
  petal: string;
  petalDeep: string;
  center: string;
  petals: number; // petal count for the SVG glyph
}

export const FLOWERS: FlowerDef[] = [
  { id: "wildflower", ar: "زهور البر", en: "Wildflowers", unlockStage: 1, petal: "#e6c979", petalDeep: "#c9a44d", center: "#0E3B2E", petals: 6 },
  { id: "jasmine", ar: "الياسمين", en: "Jasmine", unlockStage: 2, petal: "#fbf7ee", petalDeep: "#d9cbae", center: "#e9b83c", petals: 5 },
  { id: "lavender", ar: "الخزامى", en: "Lavender", unlockStage: 2, petal: "#a8c39a", petalDeep: "#87a878", center: "#e9e0c9", petals: 8 },
  { id: "tulip", ar: "التوليب", en: "Tulip", unlockStage: 3, petal: "#d98b5a", petalDeep: "#b8693a", center: "#f3e3b3", petals: 4 },
  { id: "lily", ar: "الزنبق", en: "Lily", unlockStage: 3, petal: "#f6e9b8", petalDeep: "#d4b95a", center: "#d9762e", petals: 6 },
  { id: "rose", ar: "الوردة", en: "Rose", unlockStage: 4, petal: "#e0a35f", petalDeep: "#c07f3d", center: "#f6ecd6", petals: 7 },
  { id: "sunflower", ar: "دوار الشمس", en: "Sunflower", unlockStage: 4, petal: "#f2c14e", petalDeep: "#d99a1e", center: "#7a4a1e", petals: 10 },
  { id: "cherry", ar: "زهرة الكرز", en: "Cherry Blossom", unlockStage: 5, petal: "#f0e2c0", petalDeep: "#d3b98a", center: "#c9a44d", petals: 5 },
  { id: "daffodil", ar: "النرجس", en: "Daffodil", unlockStage: 5, petal: "#f7d154", petalDeep: "#d9a81e", center: "#c9741f", petals: 6 },
  { id: "chrysanthemum", ar: "الأقحوان", en: "Chrysanthemum", unlockStage: 6, petal: "#e9953c", petalDeep: "#c9701f", center: "#f2c14e", petals: 8 },
  { id: "peony", ar: "الفاوانيا", en: "Peony", unlockStage: 6, petal: "#d8a05a", petalDeep: "#b47a35", center: "#f6ecd6", petals: 7 },
];

export interface GardenSlot {
  id: string;
  ar: string;
  en: string;
  x: number; // scene coordinates (viewBox 360x240)
  y: number;
}

export const GARDEN_SLOTS: GardenSlot[] = [
  { id: "back-center", ar: "الخلفية الوسطى", en: "Back center", x: 180, y: 178 },
  { id: "back-left", ar: "الخلفية اليسرى", en: "Back left", x: 128, y: 182 },
  { id: "back-right", ar: "الخلفية اليمنى", en: "Back right", x: 232, y: 182 },
  { id: "far-left", ar: "الطرف الأيسر", en: "Far left", x: 46, y: 194 },
  { id: "far-right", ar: "الطرف الأيمن", en: "Far right", x: 314, y: 194 },
  { id: "mid-left", ar: "الوسطى اليسرى", en: "Middle left", x: 74, y: 202 },
  { id: "mid-right", ar: "الوسطى اليمنى", en: "Middle right", x: 286, y: 202 },
  { id: "front-left", ar: "الأمامية اليسرى", en: "Front left", x: 146, y: 226 },
  { id: "front-right", ar: "الأمامية اليمنى", en: "Front right", x: 214, y: 226 },
  { id: "front-center", ar: "الأمامية الوسطى", en: "Front center", x: 180, y: 233 },
];

/* ================= Season (visual only — never affects progress) ================= */

export type Season = "spring" | "summer" | "autumn" | "winter";

export function currentSeason(d = new Date()): Season {
  const m = d.getMonth() + 1;
  if (m >= 3 && m <= 5) return "spring";
  if (m >= 6 && m <= 8) return "summer";
  if (m >= 9 && m <= 11) return "autumn";
  return "winter";
}

export const SEASON_LABEL: Record<Season, { ar: string; en: string; emoji: string }> = {
  spring: { ar: "الربيع", en: "Spring", emoji: "🌸" },
  summer: { ar: "الصيف", en: "Summer", emoji: "☀️" },
  autumn: { ar: "الخريف", en: "Autumn", emoji: "🍂" },
  winter: { ar: "الشتاء", en: "Winter", emoji: "❄️" },
};

export interface SeasonPalette {
  skyTop: string; skyBottom: string; ground: string; groundDeep: string; accent: string;
  leaf: string; leaf2: string;
}

export const SEASON_PALETTE: Record<Season, SeasonPalette> = {
  spring: { skyTop: "#FBF6E9", skyBottom: "#FDFAF1", ground: "#EFE6CE", groundDeep: "#E3D7B9", accent: "#C6A45A", leaf: "#7E9B60", leaf2: "#6A8850" },
  summer: { skyTop: "#FCF7EA", skyBottom: "#FEFBF3", ground: "#EFE8D1", groundDeep: "#E4DABE", accent: "#D0AE62", leaf: "#86A468", leaf2: "#74935A" },
  autumn: { skyTop: "#FAF3E3", skyBottom: "#FDF8EC", ground: "#EADFC4", groundDeep: "#DDCFAE", accent: "#C79A4E", leaf: "#9A8B57", leaf2: "#857749" },
  winter: { skyTop: "#F8F4E9", skyBottom: "#FCF8EF", ground: "#EFE7D4", groundDeep: "#E4DAC4", accent: "#C6A45A", leaf: "#8FA87A", leaf2: "#7B9566" },
};

/** Same seasons, drawn for the dark theme: deep emerald ground, champagne gold light. */
export const SEASON_PALETTE_DARK: Record<Season, SeasonPalette> = {
  spring: { skyTop: "#0A211B", skyBottom: "#0F2B23", ground: "#17352B", groundDeep: "#123028", accent: "#C6A45A", leaf: "#4E7350", leaf2: "#3E5C42" },
  summer: { skyTop: "#0A231C", skyBottom: "#102D24", ground: "#183A2E", groundDeep: "#13322A", accent: "#D6B76B", leaf: "#527A54", leaf2: "#426046" },
  autumn: { skyTop: "#12241C", skyBottom: "#16291F", ground: "#23362A", groundDeep: "#1B2C22", accent: "#C09A54", leaf: "#6B6A3E", leaf2: "#565633" },
  winter: { skyTop: "#0B221C", skyBottom: "#102920", ground: "#1B342B", groundDeep: "#152C25", accent: "#C6A45A", leaf: "#4F6F58", leaf2: "#3F5A47" },
};

/* ================= State ================= */

export function defaultGardenState(now = new Date()): GardenState {
  const at = now.toISOString();
  return {
    createdAt: at,
    stage: 1,
    bestPoints: 0,
    flowers: [],
    placements: {},
    events: [{ id: "created", type: "created", at }],
    lastVisit: at,
  };
}

export interface GardenRefreshResult {
  state: GardenState;
  stageUp: number[]; // stages newly reached by this refresh
  unlocked: string[]; // flowers newly unlocked by this refresh
}

/**
 * Applies real recorded progress to the garden state.
 * - Stage never regresses (a break can never wither the garden).
 * - Events use stable ids, so retries never duplicate them.
 */
export function refreshGarden(prev: GardenState, log: PrayerLog, now = new Date()): GardenRefreshResult {
  const at = now.toISOString();
  const pts = growthPoints(log);
  const computed = stageFromPoints(pts);
  const stage = Math.max(prev.stage, computed);

  const events = [...prev.events];
  const stageUp: number[] = [];
  for (let s = prev.stage + 1; s <= stage; s++) {
    events.push({ id: `stage:${s}`, type: "stage", at, ref: String(s) });
    stageUp.push(s);
  }

  const unlocked: string[] = [];
  for (const f of FLOWERS) {
    if (f.unlockStage <= stage && !prev.flowers.includes(f.id)) {
      events.push({ id: `flower:${f.id}`, type: "flower", at, ref: f.id });
      unlocked.push(f.id);
    }
  }

  const state: GardenState = {
    ...prev,
    stage,
    bestPoints: Math.max(prev.bestPoints, pts),
    flowers: unlocked.length ? [...prev.flowers, ...unlocked] : prev.flowers,
    events: events.sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id)),
    lastVisit: at,
  };
  return { state, stageUp, unlocked };
}

/** Places/removes a flower. Locked flowers are rejected; rearranging never loses unlocks or progress. */
export function placeFlower(prev: GardenState, slotId: string, flowerId: string | null, now = new Date()): GardenState {
  if (flowerId && !prev.flowers.includes(flowerId)) return prev;
  const placements = { ...prev.placements, [slotId]: flowerId };
  const events = prev.events.some((e) => e.id === "customized")
    ? prev.events
    : [...prev.events, { id: "customized", type: "customized" as const, at: now.toISOString() }];
  return { ...prev, placements, events, lastVisit: now.toISOString() };
}

/** Fills every empty slot with unlocked flowers (deterministic round-robin). Locked flowers are never used. */
export function autoDecorate(prev: GardenState, now = new Date()): GardenState {
  if (!prev.flowers.length) return prev;
  const placements = { ...prev.placements };
  let changed = false;
  for (let i = 0; i < GARDEN_SLOTS.length; i++) {
    const slot = GARDEN_SLOTS[i];
    if (!placements[slot.id]) {
      placements[slot.id] = prev.flowers[i % prev.flowers.length];
      changed = true;
    }
  }
  if (!changed) return prev;
  const events = prev.events.some((e) => e.id === "customized")
    ? prev.events
    : [...prev.events, { id: "customized", type: "customized" as const, at: now.toISOString() }];
  return { ...prev, placements, events, lastVisit: now.toISOString() };
}

/** Removes every placed flower. Unlocks and progress are untouched. */
export function clearDecorations(prev: GardenState, now = new Date()): GardenState {
  const hasAny = GARDEN_SLOTS.some((s) => prev.placements[s.id]);
  if (!hasAny) return prev;
  const events = prev.events.some((e) => e.id === "customized")
    ? prev.events
    : [...prev.events, { id: "customized", type: "customized" as const, at: now.toISOString() }];
  return { ...prev, placements: {}, events, lastVisit: now.toISOString() };
}

/** Merges local and cloud states without losing any progress, unlock, or event. */
export function mergeStates(a: GardenState, b: GardenState): GardenState {
  const byId = new Map<string, GardenEvent>();
  for (const e of [...a.events, ...b.events]) if (!byId.has(e.id)) byId.set(e.id, e);
  const events = [...byId.values()].sort((x, y) => x.at.localeCompare(y.at) || x.id.localeCompare(y.id));
  const richer = a.stage >= b.stage ? a : b; // placements come from the more advanced garden
  return {
    createdAt: a.createdAt <= b.createdAt ? a.createdAt : b.createdAt,
    stage: Math.max(a.stage, b.stage),
    bestPoints: Math.max(a.bestPoints, b.bestPoints),
    flowers: [...new Set([...a.flowers, ...b.flowers])],
    placements: { ...richer.placements },
    events,
    lastVisit: a.lastVisit >= b.lastVisit ? a.lastVisit : b.lastVisit,
  };
}

/** Defensively normalizes raw stored/cloud data. */
export function sanitizeGarden(raw: any): GardenState {
  const d = defaultGardenState();
  const events: GardenEvent[] = Array.isArray(raw?.events)
    ? raw.events.filter((e: any) => e && typeof e.id === "string" && typeof e.at === "string" && typeof e.type === "string")
    : d.events;
  return {
    createdAt: typeof raw?.createdAt === "string" ? raw.createdAt : d.createdAt,
    stage: Math.min(STAGES.length, Math.max(1, Number(raw?.stage) || 1)),
    bestPoints: Math.max(0, Number(raw?.bestPoints) || 0),
    flowers: Array.isArray(raw?.flowers)
      ? [...new Set((raw.flowers.filter((f: any) => typeof f === "string" && FLOWERS.some((x) => x.id === f)) as string[]))]
      : [],
    placements: raw?.placements && typeof raw.placements === "object" ? { ...raw.placements } : {},
    events,
    lastVisit: typeof raw?.lastVisit === "string" ? raw.lastVisit : d.lastVisit,
  };
}
