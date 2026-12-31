/**
 * سجل الرحلات + حسابات مشتركة.
 *
 * إضافة رحلة: ملف بيانات بنفس شكل JourneyData في journeys/ + سطر في JOURNEYS.
 * الكومبوننتس ما بتتغيرش.
 */
import type { JourneyCategory, JourneyData, JourneySceneData } from "./schema";
import { ardWaraAlBahr } from "./journeys/j1-ard-wara-al-bahr";

export const JOURNEYS: JourneyData[] = [ardWaraAlBahr];

export const CATEGORIES: { id: JourneyCategory; label: string }[] = [
  { id: "quran", label: "قصص قرآنية" },
  { id: "seerah", label: "السيرة النبوية" },
  { id: "history", label: "التاريخ الإسلامي" },
  { id: "civilization", label: "الحضارة الإسلامية" },
];

export function getJourney(id: string | undefined): JourneyData | null {
  if (!id) return null;
  return JOURNEYS.find((j) => j.id === id || j.slug === id) ?? null;
}

/** كل المشاهد مسطّحة بالترتيب، ومعاها رقم الفصل وعنوانه. */
export interface FlatScene {
  scene: JourneySceneData;
  chapterOrder: number;
  chapterTitle: string;
  chapterSubtitle?: string;
  /** ترتيب المشهد جوه الرحلة (0-based) */
  index: number;
}

export function flattenScenes(j: JourneyData): FlatScene[] {
  const out: FlatScene[] = [];
  for (const c of [...j.chapters].sort((a, b) => a.order - b.order)) {
    for (const s of [...c.scenes].sort((a, b) => a.order - b.order)) {
      out.push({
        scene: s,
        chapterOrder: c.order,
        chapterTitle: c.title,
        chapterSubtitle: c.subtitle,
        index: out.length,
      });
    }
  }
  return out;
}

export function sceneCount(j: JourneyData): number {
  return flattenScenes(j).length;
}

export function readingMinutes(j: JourneyData): number {
  if (j.readingMinutes) return j.readingMinutes;
  const words = flattenScenes(j).reduce((n, f) => n + f.scene.text.trim().split(/\s+/).filter(Boolean).length, 0);
  return Math.max(1, Math.round(words / 170));
}

/** مسار الصورة زي ما هو في البيانات (من غير السلاش الأول)، أو null. */
export function imagePath(p: string | null | undefined): string | null {
  if (!p) return null;
  return p.replace(/^\/+/, "");
}

export type { JourneyData, JourneySceneData, SceneLayout, JourneyCategory } from "./schema";
