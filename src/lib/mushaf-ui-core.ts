/**
 * حسابات واجهة المصحف — نقيّة (بدون React) عشان تتختبر لوحدها.
 *
 * صورة الصفحة ١٠٨٠×١٧٤٧ وفيها ١٥ سطر (`manifest.json`)، و`quran-pages.json`
 * فيه نفس الـ١٥ سطر بالنص وبنفس الترتيب — يعني السطر رقم i في البيانات هو
 * السطر رقم i في الصورة. الأرقام اللي تحت مقاسة من الصور نفسها (حدود الحبر
 * في أول وآخر سطر)، مش تخمين.
 */
import type { PageData, SurahInfo } from "./mushaf-audio-core";

export const PAGE_W = 1080;
export const PAGE_H = 1747;
export const LINES_PER_PAGE = 15;

/** أول سطر بيبدأ عند ٨٥.٥px، وارتفاع السطر ١٠٥.٠٧px */
export const TEXT_TOP = 85.5;
export const LINE_H = (PAGE_H - 2 * TEXT_TOP) / LINES_PER_PAGE;

/** حدود الكتابة أفقيًا (الكتابة من اليمين لليسار) */
export const TEXT_RIGHT = 992;
export const TEXT_LEFT = 84;

/** مقطع آية جوه سطر: من/لـ نسبة من عرض السطر، محسوبة من اليمين */
export type AyahSeg = {
  surah: number;
  ayah: number;
  line: number;
  from: number;
  to: number;
};

export type PageLayout = { segs: AyahSeg[][] };

/* ------------------------------------------------------------------ */
/*  الحروف اللي مابتعملش مسافة (تشكيل وعلامات)                          */
/* ------------------------------------------------------------------ */

const ZERO_W = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]/;
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

function arToInt(str: string): number {
  return Number(str.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d))).replace(/[^0-9]/g, ""));
}

/** تقدير عرض جزء من نص: الحروف اللي بتاخد مسافة بس، والمسافة أنصّف */
function widthOf(text: string): number {
  let w = 0;
  for (const ch of text) {
    if (ch === " ") w += 0.5;
    else if (ZERO_W.test(ch)) continue;
    else w += 1;
  }
  return w;
}

/* ------------------------------------------------------------------ */
/*  تخطيط الصفحة: كل آية فين على الصورة                                 */
/* ------------------------------------------------------------------ */

type Part = { kind: "t" | "m"; str: string; num?: number };

function splitLine(text: string): Part[] {
  const parts: Part[] = [];
  const re = /#([٠-٩]+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const before = text.slice(last, m.index);
    if (before.trim()) parts.push({ kind: "t", str: before });
    parts.push({ kind: "m", str: m[0], num: arToInt(m[1]) });
    last = m.index + m[0].length;
  }
  const rest = text.slice(last);
  if (rest.trim()) parts.push({ kind: "t", str: rest });
  return parts;
}

/**
 * بيرجّع لكل سطر في الصفحة مقاطع الآيات اللي فيه.
 * `#٣٠` معناها نهاية الآية ٣٠ — فالنص اللي قبلها لآية ٣٠، واللي بعدها لآية ٣١.
 */
export function layoutPage(page: PageData, surahs: SurahInfo[]): PageLayout {
  const segs: AyahSeg[][] = Array.from({ length: LINES_PER_PAGE }, () => []);
  let surah = page.first[0];
  let ayah = page.first[1];

  const advance = () => {
    const count = surahs[surah - 1]?.ayahs ?? 0;
    if (count && ayah >= count) {
      surah += 1;
      ayah = 1;
    } else {
      ayah += 1;
    }
  };

  page.lines.forEach((slot, line) => {
    if (line >= LINES_PER_PAGE) return;
    if (slot.h) {
      const found = surahs.find((s) => s.name === slot.h);
      if (found) surah = found.n;
      ayah = 1;
      return;
    }
    if (slot.b != null) return;
    const text = slot.t;
    if (!text) return;

    const parts = splitLine(text);
    if (!parts.length) return;
    const weights = parts.map((p) => (p.kind === "m" ? 1.7 : widthOf(p.str)));
    const total = weights.reduce((a, b) => a + b, 0) || 1;

    let acc = 0;
    for (let i = 0; i < parts.length; i += 1) {
      const from = acc / total;
      acc += weights[i];
      const to = acc / total;
      const p = parts[i];
      const cur = { surah, ayah };
      const list = segs[line];
      const prev = list[list.length - 1];
      if (prev && prev.surah === cur.surah && prev.ayah === cur.ayah) {
        prev.to = to;
      } else {
        list.push({ surah: cur.surah, ayah: cur.ayah, line, from, to });
      }
      if (p.kind === "m") {
        if (p.num != null && p.num > 0) ayah = p.num;
        advance();
      }
    }
  });

  return { segs };
}

/** كل مقاطع آية معيّنة على الصفحة (سطر أو أكتر) */
export function segsOfAyah(layout: PageLayout, surah: number, ayah: number): AyahSeg[] {
  const out: AyahSeg[] = [];
  for (const line of layout.segs) {
    for (const s of line) {
      if (s.surah === surah && s.ayah === ayah) out.push(s);
    }
  }
  return out;
}

/**
 * مقاطع الآية اللي بتتلى دلوقتي على الصفحة دي (v53).
 * بترجّع فاضي لو التلاوة واقفة أو لسه في البسملة أو الآية مش في الصفحة دي —
 * يعني العلامة بتختفي أول ما الصوت يقف، وبتظهر تاني أول ما يكمّل.
 */
export function recitingSegs(
  layout: PageLayout | null,
  now: { surah: number; ayah: number; playing: boolean; bismillah: boolean } | null,
): AyahSeg[] {
  if (!layout || !now || !now.playing || now.bismillah) return [];
  return segsOfAyah(layout, now.surah, now.ayah);
}

/**
 * حدود سطور مقاسة من الصور نفسها للصفحتين ١ و٢ بس.
 * تخطيطهم مختلف عن باقي المصحف (عنوان السورة كبير والنص بيبدأ عند ٤٩٠px مش ٨٥)،
 * فالقاعدة العامة بتطلّع الآية في مكان غلط. باقي الـ٦٠٤ صفحة على القاعدة.
 * (مقاسة من بكسلات `mushaf-pages/001.webp` و`002.webp`: حدود الحبر لكل سطر)
 */
const PAGE_LINES: Record<number, [number, number, number, number][]> = {
  1: [
    [490, 599, 84, 992], [685, 741, 367, 718], [771, 827, 294, 786], [856, 914, 244, 835],
    [940, 998, 255, 832], [1020, 1084, 254, 831], [1111, 1171, 330, 749], [1201, 1255, 417, 666],
  ],
  2: [
    [487, 596, 84, 992], [668, 745, 357, 730], [750, 822, 275, 804], [847, 909, 256, 831],
    [932, 996, 249, 832], [1018, 1080, 245, 829], [1100, 1170, 321, 760], [1198, 1251, 402, 677],
  ],
};

/** مكان مقطع الآية بالنسبة المئوية جوه صورة الصفحة */
export function segStyle(seg: AyahSeg, page?: number): {
  right: string;
  width: string;
  top: string;
  height: string;
} {
  const band = page != null ? PAGE_LINES[page]?.[seg.line] : undefined;
  const right = band ? band[3] : TEXT_RIGHT;
  const span = band ? band[3] - band[2] : TEXT_RIGHT - TEXT_LEFT;
  const xR = right - seg.from * span;
  const xL = right - seg.to * span;
  const top = band ? band[0] - 4 : TEXT_TOP + seg.line * LINE_H;
  const height = band ? band[1] - band[0] + 8 : LINE_H;
  return {
    right: `${((PAGE_W - xR) / PAGE_W) * 100}%`,
    width: `${(Math.max(0.5, xR - xL) / PAGE_W) * 100}%`,
    top: `${(top / PAGE_H) * 100}%`,
    height: `${(height / PAGE_H) * 100}%`,
  };
}

/**
 * الآية اللي تحت الإصبع.
 * `fx` و`fy` نسبة من عرض/طول الصورة (٠ = شمال/فوق).
 */
export function ayahAtPoint(layout: PageLayout, fx: number, fy: number): AyahSeg | null {
  const line = Math.max(
    0,
    Math.min(LINES_PER_PAGE - 1, Math.floor((fy * PAGE_H - TEXT_TOP) / LINE_H)),
  );
  const list = layout.segs[line] ?? [];
  if (!list.length) return null;
  const t = (TEXT_RIGHT - fx * PAGE_W) / (TEXT_RIGHT - TEXT_LEFT);
  let best = list[0];
  let bestD = Infinity;
  for (const s of list) {
    if (t >= s.from && t <= s.to) return s;
    const d = Math.min(Math.abs(t - s.from), Math.abs(t - s.to));
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

/* ------------------------------------------------------------------ */
/*  التظليل — بيتحفظ على الجهاز عشان يفضل بعد ما يقفل التطبيق            */
/* ------------------------------------------------------------------ */

export const HIGHLIGHTS_KEY = "salati.mushaf.highlights";
const MAX_HIGHLIGHTS = 400;

export const hlKey = (surah: number, ayah: number) => `${surah}:${ayah}`;

export function parseHighlights(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.filter((x): x is string => typeof x === "string" && /^\d+:\d+$/.test(x));
  } catch {
    return [];
  }
}

/** بيضيف/بيشيل آية من القائمة ويرجّع القائمة الجديدة */
export function toggleKey(list: string[], key: string): string[] {
  const next = list.includes(key) ? list.filter((k) => k !== key) : [...list, key];
  return next.length > MAX_HIGHLIGHTS ? next.slice(next.length - MAX_HIGHLIGHTS) : next;
}

/* ------------------------------------------------------------------ */
/*  بحث السور                                                          */
/* ------------------------------------------------------------------ */

export function normalizeAr(input: string): string {
  return input
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** بحث فوري في أسماء السور وأرقامها */
export function searchSurahs(surahs: SurahInfo[], query: string, limit = 8): SurahInfo[] {
  const q = normalizeAr(query);
  if (!q) return [];
  const bare = q.replace(/^سوره?\s*/, "").replace(/^ال/, "");
  /* «ال» لوحدها أو «سورة 18»: بنطابق على الكلمة المتبقية، ومش بنسيب bare فاضي يطابق كل حاجة */
  const key = bare || q;
  const num = /^\d+$/.test(key) ? Number(key) : null;
  const hits: { s: SurahInfo; rank: number }[] = [];
  for (const s of surahs) {
    const name = normalizeAr(s.name);
    const nameBare = name.replace(/^ال/, "");
    let rank = -1;
    if (String(s.n) === q || (num != null && num === s.n)) rank = 0;
    else if (name === q || (bare !== "" && nameBare === bare)) rank = 1;
    else if (name.startsWith(q) || nameBare.startsWith(key)) rank = 2;
    else if (name.includes(q) || nameBare.includes(key)) rank = 3;
    if (rank >= 0) hits.push({ s, rank });
  }
  return hits
    .sort((a, b) => a.rank - b.rank || a.s.n - b.s.n)
    .slice(0, limit)
    .map((h) => h.s);
}
