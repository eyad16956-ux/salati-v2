// نسخ سجلّ الصلوات على السحابة، بنفس أسلوب src/lib/garden.ts.
// المحلي هو الأصل: التطبيق يشتغل بدون حساب زي ما هو، والنسخة السحابية
// بتُستخدم للاسترجاع على جهاز جديد أو بعد مسح بيانات المتصفح.
import { supabase } from "@/integrations/supabase/client";
import { todayKey, PRAYER_NAMES, type PrayerName } from "./prayer";
import { getLog, setLog, type PrayerLog } from "./storage";

const TABLE = "prayer_logs";
const META_KEY = "salah:log-sync:v1";

export interface LogSyncMeta {
  lastPush?: string; // ISO
  lastError?: string;
}

export function loadSyncMeta(): LogSyncMeta {
  try { return JSON.parse(localStorage.getItem(META_KEY) || "{}"); } catch { return {}; }
}
function saveSyncMeta(meta: LogSyncMeta) {
  try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch {}
}

export function logDayCount(log: PrayerLog): number {
  return Object.keys(log || {}).length;
}

/** اتحاد السجلّين: الصلاة اللي اتسجلت في أي جهاز تفضل مسجّلة. */
export function mergeLogs(a: PrayerLog, b: PrayerLog): PrayerLog {
  const out: PrayerLog = {};
  for (const src of [a, b]) {
    for (const [date, day] of Object.entries(src || {})) {
      if (!day || typeof day !== "object") continue;
      const target: Partial<Record<PrayerName, boolean>> = out[date] || {};
      for (const p of PRAYER_NAMES) if (day[p]) target[p] = true;
      out[date] = target;
    }
  }
  return out;
}

function sameLog(a: PrayerLog, b: PrayerLog): boolean {
  const ka = Object.keys(a || {}).sort();
  const kb = Object.keys(b || {}).sort();
  if (ka.length !== kb.length) return false;
  for (let i = 0; i < ka.length; i++) {
    if (ka[i] !== kb[i]) return false;
    for (const p of PRAYER_NAMES) if (!!a[ka[i]]?.[p] !== !!b[kb[i]]?.[p]) return false;
  }
  return true;
}

async function currentUserId(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.user.id ?? null;
  } catch {
    return null;
  }
}

async function fetchCloudLog(): Promise<PrayerLog | null> {
  const { data, error } = await (supabase as any).from(TABLE)
    .select("log")
    .maybeSingle();
  if (error) throw new Error(error.message);
  const raw = (data as any)?.log;
  return raw && typeof raw === "object" ? (raw as PrayerLog) : null;
}

export async function pushLog(log: PrayerLog): Promise<boolean> {
  const uid = await currentUserId();
  if (!uid) return false;
  const { error } = await (supabase as any).from(TABLE).upsert(
    { user_id: uid, log, updated_at: new Date().toISOString() },
    { onConflict: "user_id" },
  );
  if (error) {
    saveSyncMeta({ ...loadSyncMeta(), lastError: error.message });
    return false;
  }
  saveSyncMeta({ lastPush: new Date().toISOString() });
  return true;
}

export interface LogSyncResult {
  log: PrayerLog;
  restored: boolean;   // came back from the cloud and changed what is on the device
  signedIn: boolean;
  saveError: boolean;
}

/**
 * Used when the app opens and when a session appears.
 * No account, no network call: the local log is untouched and the app works as before.
 */
export async function syncLog(local: PrayerLog = getLog()): Promise<LogSyncResult> {
  const uid = await currentUserId();
  if (!uid) return { log: local, restored: false, signedIn: false, saveError: false };

  let cloud: PrayerLog | null = null;
  try {
    cloud = await fetchCloudLog();
  } catch {
    return { log: local, restored: false, signedIn: true, saveError: true };
  }

  if (!cloud) {
    const ok = await pushLog(local);
    return { log: local, restored: false, signedIn: true, saveError: !ok };
  }

  const merged = mergeLogs(local, cloud);
  const changed = !sameLog(merged, local);
  if (changed) setLog(merged);
  if (!sameLog(merged, cloud)) await pushLog(merged);
  return { log: merged, restored: changed, signedIn: true, saveError: false };
}

let pushTimer: ReturnType<typeof setTimeout> | undefined;

/** بعد كل تعديل: رفع مؤجّل، عشان الضغط على الصلوات ما يعملش طلب لكل ضغطة. */
export function scheduleLogPush(log: PrayerLog, delay = 1500) {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => { void pushLog(log); }, delay);
}

/** ملف تصدير يفتح على أي جهاز ويُقرأ بالنص. */
export function downloadLogFile(log: PrayerLog = getLog()) {
  const payload = {
    app: "صلاتك",
    kind: "prayer-log",
    version: 1,
    exportedAt: new Date().toISOString(),
    days: log,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `salati-prayer-log-${todayKey()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
