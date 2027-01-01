import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { QuranData } from "./mushaf-audio-core";
import {
  LINES_PER_PAGE, TEXT_LEFT, TEXT_RIGHT, ayahAtPoint, layoutPage, recitingSegs, segsOfAyah, segStyle,
  normalizeAr, searchSurahs, parseHighlights, toggleKey,
} from "./mushaf-ui-core";

const quran: QuranData = JSON.parse(
  readFileSync(resolve(__dirname, "../../public/quran-pages.json"), "utf8"),
);

const pageOf = (n: number) => quran.pages[n - 1];

describe("layoutPage", () => {
  it("بيوزّع آيات الفاتحة على سطورها", () => {
    const layout = layoutPage(pageOf(1), quran.surahs);
    // البسملة في الفاتحة آية ١، وبتيجي في السطر التاني (السطر الأول عنوان السورة)
    expect(segsOfAyah(layout, 1, 1)[0].line).toBe(1);
    for (let a = 1; a <= 7; a += 1) {
      expect(segsOfAyah(layout, 1, a).length, `آية ${a}`).toBeGreaterThan(0);
    }
  });

  it("بيرجّع نفس آيات الصفحة اللي في الـmanifest", () => {
    for (const n of [2, 6, 49, 300, 604]) {
      const page = pageOf(n);
      const layout = layoutPage(page, quran.surahs);
      const found = new Set<string>();
      for (const line of layout.segs) for (const s of line) found.add(`${s.surah}:${s.ayah}`);
      expect(found.has(`${page.first[0]}:${page.first[1]}`), `صفحة ${n}`).toBe(true);
    }
  });

  it("مافيش آية برقم أكبر من عدد آيات سورتها", () => {
    for (const n of [1, 3, 100, 250, 400, 604]) {
      const layout = layoutPage(pageOf(n), quran.surahs);
      for (const line of layout.segs) {
        for (const s of line) {
          expect(s.ayah).toBeLessThanOrEqual(quran.surahs[s.surah - 1].ayahs);
          expect(s.ayah).toBeGreaterThan(0);
          expect(s.from).toBeGreaterThanOrEqual(0);
          expect(s.to).toBeLessThanOrEqual(1.0000001);
        }
      }
    }
  });

  it("كل سطر فيه ١٥ سطر بالظبط", () => {
    const layout = layoutPage(pageOf(6), quran.surahs);
    expect(layout.segs.length).toBe(LINES_PER_PAGE);
  });
});

describe("ayahAtPoint", () => {
  it("نص المقطع بيرجع لنفس الآية", () => {
    const layout = layoutPage(pageOf(6), quran.surahs);
    for (const line of layout.segs) {
      for (const s of line) {
        const mid = (s.from + s.to) / 2;
        const xPx = TEXT_RIGHT - mid * (TEXT_RIGHT - TEXT_LEFT);
        const fx = xPx / 1080;
        const fy = (85.5 + (s.line + 0.5) * 105.0667) / 1747;
        const hit = ayahAtPoint(layout, fx, fy);
        expect(hit).not.toBeNull();
        expect(`${hit!.surah}:${hit!.ayah}`).toBe(`${s.surah}:${s.ayah}`);
      }
    }
  });

  it("ضغطة بره حدود الكتابة بترجع أقرب آية في نفس السطر", () => {
    const layout = layoutPage(pageOf(6), quran.surahs);
    const hit = ayahAtPoint(layout, 0.999, 0.5);
    expect(hit).not.toBeNull();
  });
});

describe("segStyle", () => {
  it("بيرجّع نسب في حدود الصفحة", () => {
    const layout = layoutPage(pageOf(2), quran.surahs);
    for (const line of layout.segs) {
      for (const s of line) {
        const st = segStyle(s);
        const right = parseFloat(st.right);
        const width = parseFloat(st.width);
        expect(right).toBeGreaterThanOrEqual(0);
        expect(right + width).toBeLessThanOrEqual(100.0001);
      }
    }
  });
});

describe("التظليل", () => {
  it("بيضيف ويشيل", () => {
    let list: string[] = [];
    list = toggleKey(list, "2:255");
    expect(list).toEqual(["2:255"]);
    list = toggleKey(list, "2:255");
    expect(list).toEqual([]);
  });

  it("بيتجاهل المدخلات الغلط", () => {
    expect(parseHighlights("مش json")).toEqual([]);
    expect(parseHighlights('{"a":1}')).toEqual([]);
    expect(parseHighlights('["2:255","خربان","1:1"]')).toEqual(["2:255", "1:1"]);
  });
});

describe("بحث السور", () => {
  it("بيشيل التشكيل والهمزات", () => {
    expect(normalizeAr("آل عمران")).toBe("ال عمران");
    expect(normalizeAr("يسٓ")).toBe("يس");
  });

  it("بيلاقي بالاسم والرقم", () => {
    expect(searchSurahs(quran.surahs, "الكهف")[0].n).toBe(18);
    expect(searchSurahs(quran.surahs, "كهف")[0].n).toBe(18);
    expect(searchSurahs(quran.surahs, "٣٦")[0].n).toBe(36);
    expect(searchSurahs(quran.surahs, "36")[0].n).toBe(36);
    expect(searchSurahs(quran.surahs, "بقره")[0].n).toBe(2);
    expect(searchSurahs(quran.surahs, "سورة النور")[0].n).toBe(24);
    expect(searchSurahs(quran.surahs, "زشتبس")).toEqual([]);
    // v36: «ال» لوحدها بتدوّر على الأسماء اللي بتبدأ بـ«ال»، مش بترجّع أول ٦ سور
    const withAl = searchSurahs(quran.surahs, "ال");
    expect(withAl.length).toBeGreaterThan(0);
    expect(withAl.every((s) => normalizeAr(s.name).includes("ال"))).toBe(true);
    // رقم السورة مع كلمة «سورة»
    expect(searchSurahs(quran.surahs, "سورة 18")[0].n).toBe(18);
    expect(searchSurahs(quran.surahs, "سوره ١٨")[0].n).toBe(18);
    // التشكيل والهمزات مش بتفرق
    expect(searchSurahs(quran.surahs, "الكَهْف")[0].n).toBe(18);
    expect(searchSurahs(quran.surahs, "الأنفال")[0].n).toBe(8);
  });
});

describe("recitingSegs (v53)", () => {
  const layout = layoutPage(pageOf(2), quran.surahs);

  it("بيرجّع مقاطع الآية وهي شغالة", () => {
    const segs = recitingSegs(layout, { surah: 2, ayah: 1, playing: true, bismillah: false });
    expect(segs.length).toBeGreaterThan(0);
    for (const s of segs) expect(`${s.surah}:${s.ayah}`).toBe("2:1");
  });

  it("فاضي أول ما التلاوة تقف (وقفة/إيقاف)", () => {
    expect(recitingSegs(layout, { surah: 2, ayah: 1, playing: false, bismillah: false })).toEqual([]);
    expect(recitingSegs(layout, null)).toEqual([]);
  });

  it("فاضي في البسملة، وفاضي لو الآية مش في الصفحة دي", () => {
    expect(recitingSegs(layout, { surah: 2, ayah: 1, playing: true, bismillah: true })).toEqual([]);
    expect(recitingSegs(layout, { surah: 2, ayah: 200, playing: true, bismillah: false })).toEqual([]);
    expect(recitingSegs(null, { surah: 2, ayah: 1, playing: true, bismillah: false })).toEqual([]);
  });

  it("الصفحتين ١ و٢ (تخطيط مختلف) — المقاطع بتقع في نص الصفحة مش في العنوان", () => {
    for (const n of [1, 2]) {
      const lay = layoutPage(pageOf(n), quran.surahs);
      const s0 = lay.segs.flat().find((s) => s.line > 0);
      if (!s0) continue;
      const r = segStyle(s0, n);
      expect(parseFloat(r.top), `صفحة ${n}`).toBeGreaterThan(35);
    }
  });

  it("الستايل بيرجّع نسب في حدود الصفحة", () => {
    for (const s of recitingSegs(layout, { surah: 2, ayah: 2, playing: true, bismillah: false })) {
      const r = segStyle(s, 2);
      const num = (v: string) => parseFloat(v);
      expect(num(r.top)).toBeGreaterThanOrEqual(0);
      expect(num(r.top) + num(r.height)).toBeLessThanOrEqual(100.0001);
      expect(num(r.right)).toBeGreaterThanOrEqual(0);
      expect(num(r.right) + num(r.width)).toBeLessThanOrEqual(100.0001);
    }
  });
});
