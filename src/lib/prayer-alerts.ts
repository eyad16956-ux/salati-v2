// الأذان والتذكيرات: بيشتغل على كل شاشات التطبيق، مش على الرئيسية بس.
// بيتنادى مرة واحدة في __root.tsx.
import { useEffect } from "react";
import { fetchTimes, PRAYER_LABELS, PRAYER_NAMES, todayKey, type PrayerName, type Times } from "./prayer";
import { getCachedTimes, getSavedLocation, getSettings, type Settings } from "./storage";
import { notifyNow } from "./notify";
import { playAthan, unlockAthan } from "./athan";
import { ensureServiceWorker } from "./push";

/** لو المتصفح كان نايم، بنلحق الصلاة لو عدّى عليها أقل من ٣٠ دقيقة. */
const CATCH_UP_MS = 30 * 60_000;

function sentKey(kind: "athan" | "reminder", date: string, prayer: PrayerName) {
  return `salah:${kind}-sent:${date}:${prayer}`;
}

function markSent(kind: "athan" | "reminder", date: string, prayer: PrayerName): boolean {
  try {
    const key = sentKey(kind, date, prayer);
    if (localStorage.getItem(key)) return false;
    localStorage.setItem(key, "1");
    return true;
  } catch {
    return true;
  }
}

function prayerAt(day: Date, hm: string): Date {
  const [h, m] = hm.split(":").map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m, 0, 0);
}

async function timesFor(date: Date, settings: Settings): Promise<Times | null> {
  const loc = getSavedLocation();
  if (!loc) return null;
  const cached = getCachedTimes(todayKey(date));
  if (cached && typeof cached === "object" && cached.Fajr) return cached as Times;
  try {
    return await fetchTimes(loc.lat, loc.lon, date, settings.method);
  } catch {
    return null;
  }
}

/**
 * شغّال على كل الشاشات. بيفحص كل ٢٠ ثانية، وبيلحق الصلاة اللي فاتت
 * بحد أقصى ٣٠ دقيقة، وبيفتح الصوت من أول لمسة.
 */
export function usePrayerAlerts() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    let disposed = false;
    let cachedTimes: Times | null = null;
    let cachedDay = "";

    // فتح الصوت بأول لمسة — بنفس عنصر الصوت اللي هيشتغل بعدين
    const onGesture = () => { void unlockAthan(); };
    window.addEventListener("pointerdown", onGesture, { passive: true });
    window.addEventListener("keydown", onGesture);
    void ensureServiceWorker();
    // نسخة أندرويد: الأذان بيتجدول على الجهاز نفسه
    const ensureNative = () => {
      void import("./native-athan").then((m) => m.ensureNativeAthan()).catch(() => {});
    };
    ensureNative();
    document.addEventListener("resume", ensureNative);

    const tick = async () => {
      if (disposed) return;
      const settings = getSettings();
      const now = new Date();
      const day = todayKey(now);
      if (day !== cachedDay || !cachedTimes) {
        const t = await timesFor(now, settings);
        if (disposed) return;
        if (t) { cachedTimes = t; cachedDay = day; }
      }
      const times = cachedTimes;
      if (!times) return;

      for (const prayer of PRAYER_NAMES) {
        const at = prayerAt(now, times[prayer]);
        const diff = now.getTime() - at.getTime();
        if (diff < 0 || diff > CATCH_UP_MS) continue;

        if (settings.reminderMinutes > 0) {
          const remindAt = at.getTime() - settings.reminderMinutes * 60_000;
          const remindDiff = now.getTime() - remindAt;
          if (remindDiff >= 0 && remindDiff <= CATCH_UP_MS && markSent("reminder", day, prayer)) {
            if (settings.notifications) {
              void notifyNow({
                title: PRAYER_LABELS[prayer][settings.lang],
                body: settings.lang === "ar"
                  ? `باقي ${settings.reminderMinutes} دقيقة على الصلاة`
                  : `${settings.reminderMinutes} min until prayer`,
                tag: `salati-reminder-${prayer}-${day}`,
              });
            }
          }
        }

        if (markSent("athan", day, prayer)) {
          if (settings.athanSound) {
            const played = await playAthan();
            if (!played) {
              // المتصفح رفض التشغيل: بنقولها بدل ما تفضل صامتة
              void notifyNow({
                title: PRAYER_LABELS[prayer][settings.lang],
                body: settings.lang === "ar"
                  ? "حان الآن وقت الصلاة — اضغط على الشاشة عشان تسمح بالصوت."
                  : "It's time to pray — tap the screen to allow sound.",
                tag: `salati-athan-${prayer}-${day}`,
              });
            }
          }
          if (settings.notifications) {
            void notifyNow({
              title: PRAYER_LABELS[prayer][settings.lang],
              body: settings.lang === "ar" ? "حان الآن وقت الصلاة" : "It's time to pray",
              tag: `salati-athan-${prayer}-${day}`,
              playAthan: settings.athanSound,
            });
          }
        }
      }
    };

    void tick();
    const interval = window.setInterval(() => { void tick(); }, 20_000);
    const onWake = () => { void tick(); };
    window.addEventListener("focus", onWake);
    document.addEventListener("visibilitychange", onWake);
    const onVisible = () => { if (document.visibilityState === "visible") void tick(); };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      disposed = true;
      window.clearInterval(interval);
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("keydown", onGesture);
      window.removeEventListener("focus", onWake);
      document.removeEventListener("visibilitychange", onWake);
      document.removeEventListener("visibilitychange", onVisible);
      document.removeEventListener("resume", ensureNative);
    };
  }, []);
}
