import type { ArtSpec } from "./types";
import type { JourneyData, JourneySceneData } from "./schema";

/**
 * الرسومات البديلة للمشاهد (لحد ما صور إياد تتحط).
 *
 * مش جزء من بيانات الرحلة: لو حطيت رحلة جديدة، أي مشهد مش موجود في الخريطة
 * بياخد رسم افتراضي حسب نوعه ورقم فصله — يعني الصفحة ما بتبوظش أبدًا.
 */
const ART_BY_SCENE: Record<string, ArtSpec> = {
  "j1-c1-s1": { tone: "night", far: "mountain", mid: "strait", near: "sea", light: "moon", seed: "c1s1" },
  "j1-c1-s2": { tone: "night", far: "mountain", mid: "ship", near: "sea", light: "moon", seed: "c1s2" },
  "j1-c1-s3": { tone: "dawn", far: "mountain", mid: "strait", near: "ship", light: "sun", rays: true, seed: "c1s3" },
  "j1-c2-s1": { tone: "ember", far: "mountain", mid: "spears", near: "dunes", light: "sun", seed: "c2s1" },
  "j1-c2-s2": { tone: "dusk", far: "mountain", mid: "spears", near: "dunes", light: "sun", rays: true, seed: "c2s2" },
  "j1-c3-s1": { tone: "gold", far: "city", mid: "gate", near: "walls", light: "sun", seed: "c3s1" },
  "j1-c3-s2": { tone: "gold", far: "city", mid: "gate", near: "walls", light: "sun", rays: true, seed: "c3s2" },
  "j1-c4-s1": { tone: "sea", far: "city", mid: "sea", near: "ship", light: "sun", seed: "c4s1" },
  "j1-c4-s2": { tone: "sea", far: "city", mid: "walls", near: "palms", light: "sun", rays: true, seed: "c4s2" },
  "j1-c5-s1": { tone: "verdant", far: "city", mid: "horseshoe", near: "courtyard", light: "sun", seed: "c5s1" },
  "j1-c5-s2": { tone: "gold", far: "city", mid: "manuscript", near: "lantern", light: "moon", seed: "c5s2" },
  "j1-c5-s3": { tone: "night", far: "stars", mid: "manuscript", near: "lantern", light: "moon", seed: "c5s3" },
};

const FALLBACK_TONES = ["night", "dusk", "sand", "sea", "verdant"] as const;

export function artForScene(scene: JourneySceneData, chapterOrder: number): ArtSpec {
  const hit = ART_BY_SCENE[scene.id];
  if (hit) return hit;
  const tone = FALLBACK_TONES[(Math.max(1, chapterOrder) - 1) % FALLBACK_TONES.length];
  if (scene.layout === "chapter-title") return { tone, far: "city", mid: "gate", near: "walls", light: "sun", seed: scene.id };
  if (scene.layout === "quiet-text") return { tone: "night", far: "stars", mid: "manuscript", near: "lantern", light: "moon", seed: scene.id };
  return { tone, far: "mountain", mid: "city", near: "dunes", light: "sun", seed: scene.id };
}

export function coverArtFor(journey: JourneyData): ArtSpec {
  if (journey.id === "j1") return { tone: "dawn", far: "mountain", mid: "strait", near: "ship", light: "sun", rays: true, seed: "j1-cover" };
  return { tone: "dusk", far: "mountain", mid: "city", near: "dunes", light: "sun", rays: true, seed: `${journey.id}-cover` };
}
