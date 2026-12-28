import { describe, expect, it } from "vitest";
import {
  growthPoints, stageFromPoints, refreshGarden, placeFlower, mergeStates,
  sanitizeGarden, defaultGardenState, STAGES, FLOWERS, GARDEN_SLOTS, autoDecorate, clearDecorations,
} from "./garden-core";
import type { PrayerLog } from "./storage";

const FULL_DAY = { Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true } as const;

function buildLog(days: number): PrayerLog {
  const log: PrayerLog = {};
  for (let i = 0; i < days; i++) {
    const key = `2026-01-${String(i + 1).padStart(2, "0")}`;
    log[key] = { ...FULL_DAY };
  }
  return log;
}

describe("growthPoints", () => {
  it("scores 1 point per prayer plus 2 for a full day (7 for 5/5)", () => {
    expect(growthPoints({ "2026-01-01": { ...FULL_DAY } })).toBe(7);
  });

  it("scores only marked prayers for a partial day", () => {
    expect(growthPoints({ "2026-01-01": { Fajr: true, Dhuhr: true } })).toBe(2);
  });

  it("ignores empty/absent days", () => {
    expect(growthPoints({})).toBe(0);
    expect(growthPoints({ "2026-01-01": {} } as PrayerLog)).toBe(0);
  });
});

describe("stageFromPoints", () => {
  it("matches the documented thresholds (0,3,12,30,60,120)", () => {
    expect(stageFromPoints(0)).toBe(1);
    expect(stageFromPoints(3)).toBe(2);
    expect(stageFromPoints(12)).toBe(3);
    expect(stageFromPoints(30)).toBe(4);
    expect(stageFromPoints(60)).toBe(5);
    expect(stageFromPoints(120)).toBe(6);
    expect(stageFromPoints(120)).toBe(STAGES.length);
  });
});

describe("refreshGarden", () => {
  it("never regresses the stage when progress pauses", () => {
    const advanced: any = { ...defaultGardenState(new Date("2026-01-01")), stage: 4 };
    const r = refreshGarden(advanced, {}, new Date("2026-01-02"));
    expect(r.state.stage).toBe(4);
    expect(r.stageUp).toEqual([]);
  });

  it("advances stages and unlocks flowers from real progress", () => {
    const fresh = defaultGardenState(new Date("2026-01-01"));
    const r = refreshGarden(fresh, buildLog(18), new Date("2026-01-19")); // 18 full days = 126 pts
    expect(r.state.stage).toBe(6);
    expect(r.stageUp).toEqual([2, 3, 4, 5, 6]);
    expect(r.unlocked).toEqual(FLOWERS.map((f) => f.id));
    expect(r.state.flowers).toHaveLength(FLOWERS.length);
  });

  it("uses stable event ids so retries never duplicate events", () => {
    const fresh = defaultGardenState(new Date("2026-01-01"));
    const log = buildLog(18);
    const first = refreshGarden(fresh, log, new Date("2026-01-19"));
    const retry = refreshGarden(first.state, log, new Date("2026-01-20"));
    expect(retry.state.events.length).toBe(first.state.events.length);
    expect(retry.stageUp).toEqual([]);
    expect(retry.unlocked).toEqual([]);
  });
});

describe("placeFlower", () => {
  it("rejects locked flowers without changing state", () => {
    const s = defaultGardenState(new Date("2026-01-01"));
    expect(s.flowers).toHaveLength(0);
    expect(placeFlower(s, "front-left", "rose", new Date("2026-01-01"))).toBe(s);
  });

  it("places and removes unlocked flowers, recording a single customized event", () => {
    const base: any = { ...defaultGardenState(new Date("2026-01-01")), flowers: ["wildflower"] };
    const placed = placeFlower(base, "front-left", "wildflower", new Date("2026-01-02"));
    expect(placed.placements["front-left"]).toBe("wildflower");
    expect(placed.events.filter((e) => e.type === "customized")).toHaveLength(1);
    const again = placeFlower(placed, "mid-left", "wildflower", new Date("2026-01-03"));
    expect(again.events.filter((e) => e.type === "customized")).toHaveLength(1);
    const removed = placeFlower(again, "front-left", null, new Date("2026-01-04"));
    expect(removed.placements["front-left"]).toBeNull();
  });
});

describe("autoDecorate", () => {
  it("fills empty slots round-robin using only unlocked flowers", () => {
    const base: any = { ...defaultGardenState(new Date("2026-01-01")), flowers: ["wildflower", "jasmine"] };
    const decorated = autoDecorate(base, new Date("2026-01-02"));
    for (const slot of GARDEN_SLOTS) {
      expect(decorated.flowers).toContain(decorated.placements[slot.id]);
    }
    expect(Object.keys(decorated.placements)).toHaveLength(GARDEN_SLOTS.length);
    expect(decorated.events.filter((e) => e.type === "customized")).toHaveLength(1);
  });

  it("does nothing without unlocked flowers and is idempotent when full", () => {
    const empty = defaultGardenState(new Date("2026-01-01"));
    expect(autoDecorate(empty)).toBe(empty);
    let state: any = { ...defaultGardenState(new Date("2026-01-01")), flowers: ["wildflower"] };
    for (const slot of GARDEN_SLOTS) state = autoDecorate(state, new Date("2026-01-02"));
    expect(autoDecorate(state, new Date("2026-01-03"))).toBe(state);
  });
});

describe("clearDecorations", () => {
  it("empties placements but keeps unlocks", () => {
    const base: any = { ...defaultGardenState(new Date("2026-01-01")), flowers: ["rose"], placements: { "front-left": "rose" } };
    const cleared = clearDecorations(base, new Date("2026-01-02"));
    expect(GARDEN_SLOTS.every((s) => !cleared.placements[s.id])).toBe(true);
    expect(cleared.flowers).toEqual(["rose"]);
    expect(clearDecorations(cleared, new Date("2026-01-03"))).toBe(cleared);
  });
});

describe("mergeStates", () => {
  it("unions progress, unlocks and events without regressing", () => {
    const a: any = {
      ...defaultGardenState(new Date("2026-01-01")),
      stage: 2, flowers: ["wildflower"],
      events: [{ id: "created", type: "created", at: "2026-01-01T00:00:00Z" }, { id: "stage:2", type: "stage", at: "2026-01-02T00:00:00Z", ref: "2" }],
      lastVisit: "2026-01-03T00:00:00Z",
    };
    const b: any = {
      ...defaultGardenState(new Date("2026-01-01")),
      stage: 4, flowers: ["wildflower", "jasmine"],
      placements: { "front-left": "jasmine" },
      events: [{ id: "created", type: "created", at: "2026-01-01T00:00:00Z" }, { id: "stage:4", type: "stage", at: "2026-01-04T00:00:00Z", ref: "4" }],
      lastVisit: "2026-01-04T00:00:00Z",
    };
    const m = mergeStates(a, b);
    expect(m.stage).toBe(4);
    expect(m.flowers.sort()).toEqual(["jasmine", "wildflower"]);
    expect(m.events.map((e) => e.id)).toContain("stage:2");
    expect(m.events.map((e) => e.id)).toContain("stage:4");
    expect(m.placements).toEqual(b.placements);
    expect(m.lastVisit).toBe("2026-01-04T00:00:00Z");
  });
});

describe("sanitizeGarden", () => {
  it("clamps and filters malformed data", () => {
    const clean = sanitizeGarden({
      stage: 99, bestPoints: -5, flowers: ["nope", "rose"],
      events: "x", placements: null, lastVisit: 42,
    });
    expect(clean.stage).toBe(STAGES.length);
    expect(clean.bestPoints).toBe(0);
    expect(clean.flowers).toEqual(["rose"]);
    expect(clean.events.length).toBeGreaterThan(0); // falls back to the "created" event
    expect(typeof clean.lastVisit).toBe("string");
  });
});
