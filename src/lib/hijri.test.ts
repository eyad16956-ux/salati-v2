import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  HIJRI_MONTHS, getHijriAdjustment, hijriInfo, setHijriAdjustment, specialDay,
  type HijriInfo,
} from "./hijri";

/* Minimal localStorage stub for the node test environment. */
let store: Record<string, string> = {};
beforeEach(() => {
  store = {};
  (globalThis as any).localStorage = {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => { store[k] = String(v); },
    removeItem: (k: string) => { delete store[k]; },
  };
});
afterEach(() => {
  delete (globalThis as any).localStorage;
});

function infoOf(day: number, month: number, isRamadan = false): HijriInfo {
  return { isRamadan: isRamadan || month === 9, day, month, year: 1447, monthAr: HIJRI_MONTHS[month - 1]?.ar || "", monthEn: HIJRI_MONTHS[month - 1]?.en || "", weekdayAr: "الجمعة", weekdayEn: "Friday" };
}

describe("hijri month names", () => {
  it("names Ramadan correctly (month 9)", () => {
    expect(HIJRI_MONTHS[8].ar).toBe("رمضان");
    expect(HIJRI_MONTHS[8].en).toBe("Ramadan");
    expect(HIJRI_MONTHS).toHaveLength(12);
  });
});

describe("hijri day adjustment", () => {
  it("stores and reads the adjustment", () => {
    setHijriAdjustment(1);
    expect(getHijriAdjustment()).toBe(1);
    setHijriAdjustment(-2);
    expect(getHijriAdjustment()).toBe(-2);
  });

  it("clamps the adjustment to ±2", () => {
    setHijriAdjustment(5);
    expect(getHijriAdjustment()).toBe(2);
    setHijriAdjustment(-9);
    expect(getHijriAdjustment()).toBe(-2);
  });

  it("shifts the Hijri day by the adjustment", () => {
    const fixed = new Date(2026, 10, 1); // Nov 1 2026
    setHijriAdjustment(0);
    const base = hijriInfo(fixed);
    setHijriAdjustment(1);
    const shifted = hijriInfo(fixed);
    // day advanced by 1 (rolling over month end is fine: diff in absolute days = 1)
    const diff = shifted.day - base.day + (shifted.month - base.month) * 30;
    expect(Math.abs(diff)).toBe(1);
    setHijriAdjustment(0);
  });
});

describe("no forced Ramadan", () => {
  it("ignores leftover override keys and keeps the real Hijri date", () => {
    store["salah:ramadan-force"] = "1";
    store["salah:ramadan-force-day"] = "17";
    setHijriAdjustment(0);
    const d = new Date(2026, 5, 15);
    const info = hijriInfo(d);
    const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric" })
      .formatToParts(d);
    const month = Number(parts.find((x) => x.type === "month")?.value);
    const day = Number(parts.find((x) => x.type === "day")?.value);
    expect(info.month).toBe(month);
    expect(info.day).toBe(day);
  });
});

describe("special days", () => {
  it("detects Ashura (1/10), Arafah (12/9) and Hijri New Year (1/1)", () => {
    expect(specialDay(infoOf(10, 1))?.ar).toBe("يوم عاشوراء");
    expect(specialDay(infoOf(10, 1))?.en).toBe("Day of Ashura");
    expect(specialDay(infoOf(9, 12))?.ar).toBe("يوم عرفة");
    expect(specialDay(infoOf(1, 1))?.en).toBe("Hijri New Year");
  });

  it("detects Eid al-Fitr (10/1) and Eid al-Adha (12/10)", () => {
    expect(specialDay(infoOf(1, 10))?.ar).toBe("عيد الفطر");
    expect(specialDay(infoOf(1, 10))?.en).toBe("Eid al-Fitr");
    expect(specialDay(infoOf(10, 12))?.ar).toBe("عيد الأضحى");
    expect(specialDay(infoOf(10, 12))?.en).toBe("Eid al-Adha");
  });

  it("flags odd nights of the last ten Ramadan nights", () => {
    expect(specialDay(infoOf(27, 9))?.ar).toContain("القدر");
    expect(specialDay(infoOf(23, 9))).not.toBeNull();
    expect(specialDay(infoOf(12, 9))).toBeNull(); // outside last ten
    expect(specialDay(infoOf(24, 9))).toBeNull(); // even night
  });

  it("returns null for ordinary days and empty info", () => {
    expect(specialDay(infoOf(3, 5))).toBeNull();
    expect(specialDay({ ...infoOf(0, 0) })).toBeNull();
  });
});
