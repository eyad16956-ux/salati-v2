// الأذان والتذكيرات: بيشتغل على كل شاشات التطبيق، مش على الرئيسية بس.
// بيتنادى مرة واحدة في __root.tsx.
import { useEffect } from "react";
import { fetchTimes, PRAYER_LABELS, PRAYER_NAMES, todayKey, type PrayerName, type Times } from "./prayer";
import { getCachedTimes, getSavedLocation, getSettings, type Settings } from "./storage";
import { notifyNow } from "./notify";
import { playAthan, unlockAthan } from "./athan";
import { ensureServiceWorker, getExistingPushSubscription } from "./push";
import { getWird, wirdDoneToday } from "./wird";

/** لو المتصفح كان نايم، بنلحق الصلاة لو عدّى عليها أقل من ٣٠ دقيقة. */
const CATCH_UP_MS = 30 * 60_000;

type SentKind = "athan" | "reminder" | "wird";

function sentKey(kind: SentKind, date: string, prayer: PrayerName | "wird") {
  return `salah:${kind}-sent:${date}:${prayer}`;
}

function markSent(kind: SentKind, date: string, prayer: PrayerName | "wird"): boolean {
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
    // لو فيه اشتراك push، تنبيه «وردي» بييجي من السيرفر — مش بنبعته تاني من هنا
    let hasPush = false;
    void getExistingPushSubscription().then((s) => { hasPush = !!s; }).catch(() => {});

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

      // تنبيه «وردي» اليومي — بيشتغل ولو مفيش اشتراك push
      const wird = getWird();
      if (wird.remindOn && wird.remindAt && !wirdDoneToday(wird)) {
        const at = prayerAt(now, wird.remindAt);
        const diff = now.getTime() - at.getTime();
        if (diff >= 0 && diff <= CATCH_UP_MS && markSent("wird", day, "wird")) {
          if (!hasPush) {
            void notifyNow({
              title: settings.lang === "ar" ? "وردك النهاردة 📖" : "Your daily wird 📖",
              body: settings.lang === "ar"
                ? `باقي ${Math.max(1, wird.perDay - wird.pages)} صفحات وخلاص وردك`
                : `${Math.max(1, wird.perDay - wird.pages)} pages left in today's portion`,
              tag: `salati-wird-${day}`,
            });
          }
        }
      }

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
