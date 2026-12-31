/**
 * تقدّم الرحلات — محفوظ محليًا في localStorage.
 *
 * الشكل بسيط ومتسلسل (JSON) عن قصد: أي مزامنة مستقبلية تقرا getAllProgress()
 * وترفعها، وتكتب بـ saveProgress/mergeRemote من غير ما تتغير واجهة القسم.
 */

const KEY = "salah:rihlat:v1";
const MOTION_KEY = "salah:rihlat:motion";

export interface JourneyProgress {
  /** آخر مشهد وصل له (فهرس في scenes) */
  sceneIndex: number;
  /** رقم الفصل الحالي */
  chapter: number;
  /** إجمالي المشاهد وقت الحفظ */
  total: number;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
}

interface Store {
  v: 1;
  journeys: Record<string, JourneyProgress>;
}

function emptyStore(): Store {
  return { v: 1, journeys: {} };
}

function readStore(): Store {
  if (typeof window === "undefined") return emptyStore();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Store;
    if (!parsed || parsed.v !== 1 || typeof parsed.journeys !== "object" || !parsed.journeys) {
      return emptyStore();
    }
    return parsed;
  } catch {
    return emptyStore();
  }
}

function writeStore(store: Store) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* التخزين ممتلئ أو ممنوع — الرحلات تفضل شغالة من غير حفظ */
  }
}

export function getAllProgress(): Record<string, JourneyProgress> {
  return readStore().journeys;
}

export function getProgress(journeyId: string): JourneyProgress | null {
  const p = readStore().journeys[journeyId];
  if (!p || typeof p.sceneIndex !== "number") return null;
  return p;
}

export function saveProgress(
  journeyId: string,
  next: { sceneIndex: number; chapter: number; total: number },
): JourneyProgress {
  const store = readStore();
  const prev = store.journeys[journeyId];
  const now = new Date().toISOString();
  const p: JourneyProgress = {
    sceneIndex: Math.max(0, next.sceneIndex),
    chapter: Math.max(1, next.chapter),
    total: Math.max(1, next.total),
    startedAt: prev?.startedAt ?? now,
    updatedAt: now,
    completedAt: prev?.completedAt,
  };
  store.journeys[journeyId] = p;
  writeStore(store);
  return p;
}

export function completeJourney(journeyId: string, total: number): JourneyProgress {
  const store = readStore();
  const prev = store.journeys[journeyId];
  const now = new Date().toISOString();
  const p: JourneyProgress = {
    sceneIndex: Math.max(0, total),
    chapter: prev?.chapter ?? 1,
    total: Math.max(1, total),
    startedAt: prev?.startedAt ?? now,
    updatedAt: now,
    completedAt: prev?.completedAt ?? now,
  };
  store.journeys[journeyId] = p;
  writeStore(store);
  return p;
}

export function clearProgress(journeyId: string) {
  const store = readStore();
  delete store.journeys[journeyId];
  writeStore(store);
}

/** نسبة التقدّم 0..1 — الشاشة الختامية بتحسب كمشهد زيادة. */
export function progressRatio(p: JourneyProgress | null, total: number): number {
  if (!p || total <= 0) return 0;
  if (p.completedAt) return 1;
  return Math.min(1, Math.max(0, (p.sceneIndex + 1) / (total + 1)));
}

export function isCompleted(p: JourneyProgress | null): boolean {
  return !!p?.completedAt;
}

/* ---------------- المؤثرات ---------------- */

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/** إعداد المؤثرات: true = مؤثرات، false = بدون. null = ما اختارش، نتبع الجهاز. */
export function getMotionPreference(): boolean | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(MOTION_KEY);
    if (raw === "1") return true;
    if (raw === "0") return false;
  } catch {
    /* ignore */
  }
  return null;
}

export function setMotionPreference(on: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MOTION_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
}
