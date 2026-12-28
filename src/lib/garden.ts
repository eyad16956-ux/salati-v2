// Garden persistence + cloud sync. Pure rules live in garden-core.ts.
import { supabase } from "@/integrations/supabase/client";
import type { PrayerLog } from "./storage";
import {
  defaultGardenState, mergeStates, refreshGarden, sanitizeGarden,
  stageFromPoints, growthPoints, STAGES,
  type GardenState,
} from "./garden-core";

export * from "./garden-core";

const GARDEN_KEY = "salah:garden:v1";

/* ---------- Local (guest + offline cache) ---------- */

export function loadLocalGarden(): GardenState | null {
  try {
    const raw = localStorage.getItem(GARDEN_KEY);
    if (!raw) return null;
    return sanitizeGarden(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveLocalGarden(s: GardenState): void {
  try {
    localStorage.setItem(GARDEN_KEY, JSON.stringify(s));
  } catch {}
}

/** Cheap local-only update (used after each prayer toggle so events are recorded immediately). */
export function updateGardenFromLog(log: PrayerLog, now = new Date()): GardenState {
  const prev = loadLocalGarden() ?? defaultGardenState(now);
  const { state } = refreshGarden(prev, log, now);
  saveLocalGarden(state);
  return state;
}

/** Current stage for previews — max of persisted stage and freshly computed stage. */
export function previewGardenStage(log: PrayerLog): number {
  const pts = growthPoints(log);
  const local = loadLocalGarden();
  const persisted = local?.stage ?? 0;
  return Math.max(1, persisted, stageFromPoints(pts));
}

/* ---------- Cloud (signed-in sync; RLS scopes every read/write to auth.uid()) ---------- */

export async function fetchCloudGarden(): Promise<GardenState | null> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;
  const { data, error } = await (supabase.from("gardens") as any)
    .select("state")
    .eq("user_id", session.user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as any)?.state ? sanitizeGarden((data as any).state) : null;
}

export async function saveCloudGarden(state: GardenState): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;
  const { error } = await (supabase.from("gardens") as any).upsert(
    { user_id: session.user.id, stage: state.stage, state, updated_at: new Date().toISOString() },
    { onConflict: "user_id" },
  );
  if (error) throw new Error(error.message);
}

export interface GardenSyncResult {
  state: GardenState;
  stageUp: number[];
  unlocked: string[];
  signedIn: boolean;
  saveError: boolean;
}

/**
 * Full sync used when the garden opens:
 * local + cloud are merged (union of progress/unlocks/events, never regresses),
 * real recorded progress is applied, then the merged state is saved back.
 */
export async function syncGarden(log: PrayerLog, now = new Date()): Promise<GardenSyncResult> {
  const local = loadLocalGarden() ?? defaultGardenState(now);
  const { data: { session } } = await supabase.auth.getSession();
  const signedIn = !!session;

  let base = local;
  if (signedIn) {
    try {
      const cloud = await fetchCloudGarden();
      if (cloud) base = mergeStates(local, cloud);
    } catch {}
  }

  const { state, stageUp, unlocked } = refreshGarden(base, log, now);
  saveLocalGarden(state);

  let saveError = false;
  if (signedIn) {
    try {
      await saveCloudGarden(state);
    } catch {
      saveError = true;
    }
  }
  return { state, stageUp, unlocked, signedIn, saveError };
}

export const GARDEN_STAGE_COUNT = STAGES.length;
