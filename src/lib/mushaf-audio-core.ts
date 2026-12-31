/**
 * «اسمع المصحف» — الجزء النقي: أنواع، ربط الصفحة بالآيات، والتوقيتات.
 * من غير React ولا DOM عشان يتجرّب لوحده.
 */
import { assetUrl } from "./api";

/* ------------------------------------------------------------------ */
/*  الأنواع                                                            */
/* ------------------------------------------------------------------ */

export type SurahInfo = { n: number; name: string; ayahs: number; page: number };
export type LineSlot = { h?: string; b?: number; t?: string };
export type PageData = { n: number; juz: number; first: [number, number]; lines: LineSlot[] };
export type QuranData = { bismillah: string; surahs: SurahInfo[]; pages: PageData[] };

export type Reciter = {
  id: string;
  name: string;
  read: number;
  base: string;
  /** سور مفيش لها تلاوة عند القارئ ده */
  missing: number[];
};

/** توقيتات سورة: b = آخر البسملة (لو التسجيل فيها بسملة)، a = [بداية، نهاية] لكل آية. */
export type SurahTiming = { b?: number; a: number[] };
export type TimingsFile = { reciters: Reciter[]; t: Record<string, Record<string, SurahTiming>> };

export type AudioMark = { rec: string; page: number; surah: number; ayah: number };

export const AUDIO_KEY = "salati.mushaf.audio";

/** ملف التوقيتات المولّد وقت البناء — على نفس أساس الموقع (sub-path على Pages). */
const BASE_URL = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? "/";
export const TIMINGS_URL = `${BASE_URL}quran-timings.json`;

/* ------------------------------------------------------------------ */
/*  ربط الصفحة بالآيات                                                 */
/* ------------------------------------------------------------------ */

/** رقم الآية العام (١..٦٢٣٦) لكل سورة — cum[s-1] + ayah */
export function ayahCum(surahs: SurahInfo[]): number[] {
  const cum: number[] = [];
  let total = 0;
  for (const s of surahs) {
    cum.push(total);
    total += s.ayahs;
  }
  return cum;
}

export function globalOf(cum: number[], surah: number, ayah: number): number {
  return (cum[surah - 1] ?? 0) + ayah;
}

/** الصفحة اللي فيها الآية العامة دي (١..٦٠٤) */
export function pageOfAyah(cum: number[], pages: PageData[], g: number): number {
  let lo = 0;
  let hi = pages.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    const f = pages[mid].first;
    if (globalOf(cum, f[0], f[1]) <= g) lo = mid;
    else hi = mid - 1;
  }
  return lo + 1;
}

/** أول وآخر آية عامة في الصفحة */
export function pageRange(quran: QuranData, cum: number[], page: number): [number, number] {
  const pages = quran.pages;
  const i = Math.min(pages.length, Math.max(1, page)) - 1;
  const f = pages[i].first;
  const first = globalOf(cum, f[0], f[1]);
  if (i + 1 < pages.length) {
    const n = pages[i + 1].first;
    return [first, globalOf(cum, n[0], n[1]) - 1];
  }
  const lastSurah = quran.surahs[quran.surahs.length - 1];
  const total = cum[cum.length - 1] + lastSurah.ayahs;
  return [first, Math.max(first, total)];
}

/** نص الآيات اللي في الصفحة، بالترتيب — من سطور الصفحة نفسها. */
export function pageAyahTexts(p: PageData): string[] {
  const joined = p.lines
    .map((l) => l.t ?? "")
    .filter(Boolean)
    .join(" ");
  const parts = joined.split(/#[\u0660-\u0669]+/g).map((s) => s.replace(/\s+/g, " ").trim());
  while (parts.length && !parts[0]) parts.shift();
  while (parts.length && !parts[parts.length - 1]) parts.pop();
  return parts;
}

export type PageAyah = { g: number; surah: number; ayah: number; text: string };

/** آيات الصفحة كاملة: رقم عام + سورة/آية + النص */
export function pageAyahs(quran: QuranData, cum: number[], page: number): PageAyah[] {
  const p = quran.pages[page - 1];
  if (!p) return [];
  const [first, last] = pageRange(quran, cum, page);
  const texts = pageAyahTexts(p);
  const count = Math.max(1, last - first + 1);
  const out: PageAyah[] = [];
  let idx = 0;
  for (let s = 1; s <= quran.surahs.length && idx < count; s++) {
    const start = cum[s - 1];
    const end = start + quran.surahs[s - 1].ayahs;
    if (first - 1 >= end || last - 1 < start) continue;
    for (let g = Math.max(first, start + 1); g <= Math.min(last, end); g++) {
      out.push({ g, surah: s, ayah: g - start, text: texts[idx] ?? "" });
      idx++;
    }
  }
  // لو السطور طلّعت آيات أقل/أكتر من المتوقع، بنكمّل العدد من غير نص بدل ما نكسر الترتيب
  while (out.length < count) {
    const g = first + out.length;
    out.push({ g, surah: p.first[0], ayah: g - cum[p.first[0] - 1], text: "" });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/*  التوقيتات + الصوت                                                  */
/* ------------------------------------------------------------------ */

export function surahUrl(rec: Reciter, surah: number): string {
  return `${rec.base}${String(surah).padStart(3, "0")}.mp3`;
}

/** فهرس الآية اللي الوقت ده جواها (٠-based)، أو -١ لو لسه في البسملة */
export function ayahIndexAt(t: SurahTiming, ms: number): number {
  const a = t.a;
  const n = a.length / 2;
  for (let i = 0; i < n; i++) {
    if (ms < a[i * 2 + 1]) return i;
  }
  return n - 1;
}

export function readAudioMark(): AudioMark | null {
  try {
    const raw = localStorage.getItem(AUDIO_KEY);
    if (!raw) return null;
    const m = JSON.parse(raw) as Partial<AudioMark>;
    if (!m || typeof m.page !== "number" || typeof m.surah !== "number" || typeof m.ayah !== "number") return null;
    return { rec: String(m.rec || "yasser"), page: m.page, surah: m.surah, ayah: m.ayah };
  } catch {
    return null;
  }
}

export function saveAudioMark(m: AudioMark | null): void {
  try {
    if (m) localStorage.setItem(AUDIO_KEY, JSON.stringify(m));
    else localStorage.removeItem(AUDIO_KEY);
  } catch {
    /* لا شيء */
  }
}

export const DEFAULT_RECITERS: Reciter[] = [
  { id: "yasser", name: "ياسر الدوسري", read: 92, base: "https://cdn.mp3quran.net/audio/yasser-dosari/r1/", missing: [] },
  { id: "sobhi", name: "إسلام صبحي", read: 253, base: "https://cdn.mp3quran.net/audio/islam-sobhi/r1/", missing: [37, 39, 40, 45, 65] },
];

