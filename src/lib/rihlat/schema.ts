/**
 * شكل بيانات الرحلة — نفس شكل ملف JSON اللي بييجي من المحتوى، حرفيًا.
 *
 * عشان تبدّل الرحلة: حط ملف بيانات جديد بنفس الشكل في src/lib/rihlat/journeys/
 * وسجّله في index.ts. مفيش أي تعديل في الكومبوننتس.
 *
 * (الرسومات البديلة مش جزء من البيانات — شوف art.ts.)
 */

export type SceneLayout =
  | "chapter-title"
  | "full-bleed"
  | "text-over-image"
  | "image-plus-text"
  | "quiet-text";

export interface JourneyCoverData {
  /** مسار الصورة، مثال: /images/rihlat/j1-cover.jpg */
  image: string;
  /** المقاس المطلوب، مثال: 1200x1600 */
  size: string;
  /** وصف المشهد بالعربي — ده اللي بيتولّد عليه */
  imageDescription: string;
  /** الوصف الإنجليزي الكامل لتوليد الصورة */
  imagePrompt: string;
}

export interface JourneySourceData {
  id: string;
  author: string;
  died?: string;
  title: string;
  note?: string;
}

export interface JourneySceneData {
  id: string;
  order: number;
  title: string;
  /** نص المشهد */
  text: string;
  /** مسار الصورة أو null للمشاهد اللي من غير صورة */
  image: string | null;
  imageDescription: string;
  imagePrompt: string | null;
  layout: SceneLayout;
  /** مقاس الصورة، مثال: 1080x1920 */
  size?: string;
  /** ملاحظة مصدر بتظهر تحت النص */
  sourceNote?: string;
  /** الدروس — في مشهد الخاتمة */
  lessons?: string[];
  /** المصادر المختصرة — في مشهد الخاتمة */
  sourcesShort?: string[];
}

export interface JourneyChapterData {
  id: string;
  order: number;
  title: string;
  subtitle?: string;
  summary?: string;
  sourceIds?: string[];
  scenes: JourneySceneData[];
}

export type JourneyCategory = "quran" | "seerah" | "history" | "civilization";

export interface JourneyData {
  id: string;
  slug: string;
  /** تصنيف الرحلة — بيستخدم في فلاتر صفحة الرحلات */
  category?: JourneyCategory;
  title: string;
  subtitle?: string;
  period?: string;
  summary: string;
  readingMinutes?: number;
  cover: JourneyCoverData;
  disclaimer?: string;
  sources: JourneySourceData[];
  chapters: JourneyChapterData[];
  version?: string;
  sceneCount?: number;
}
