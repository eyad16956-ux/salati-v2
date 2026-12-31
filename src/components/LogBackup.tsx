// نسخة احتياطية من سجلّ الصلوات: تصدير ملف، واسترجاعه على أي جهاز.
// الاسترجاع مش بيمسح حاجة من غير ما يسأل الأول.
import { useRef, useState } from "react";
import { Download, Upload, AlertTriangle, Check, Loader2 } from "lucide-react";
import {
  applyImportedLog, downloadLogFile, logStats, parseLogFile, type BackupStats,
} from "@/lib/log-sync";
import { getLog, type PrayerLog } from "@/lib/storage";
import { scheduleStatsPush } from "@/lib/social-stats";

const MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

/** "2026-12-31" ← "31 ديسمبر 2026" */
function niceDate(key: string | null, lang: "ar" | "en"): string {
  if (!key) return "";
  const [y, m, d] = key.split("-").map(Number);
  if (lang === "en") {
    return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }
  return `${d} ${MONTHS_AR[m - 1]} ${y}`;
}

function daysLabel(n: number, lang: "ar" | "en"): string {
  if (lang === "en") return n === 1 ? "1 day" : `${n} days`;
  if (n === 1) return "يوم واحد";
  if (n === 2) return "يومين";
  if (n >= 3 && n <= 10) return `${n} أيام`;
  return `${n} يوم`;
}

function prayersLabel(n: number, lang: "ar" | "en"): string {
  if (lang === "en") return n === 1 ? "1 prayer" : `${n} prayers`;
  return `${n} صلاة`;
}

interface Pending {
  log: PrayerLog;
  stats: BackupStats;
  local: BackupStats;
}

/**
 * زرارين: تصدير ملف السجلّ، واسترجاع ملف على الجهاز ده.
 * الاسترجاع بيفتح رسالة فيها ملخّص الملف، وبيسأل قبل ما يلمس أي حاجة موجودة.
 */
export function LogBackupButtons({
  lang,
  onImported,
  size = "md",
}: {
  lang: "ar" | "en";
  onImported?: (log: PrayerLog) => void;
  size?: "md" | "sm";
}) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const btn = size === "sm"
    ? "flex items-center gap-1 rounded-full border border-border bg-background px-3 py-2 text-[11px] font-bold text-foreground/80"
    : "flex w-full items-center justify-center gap-1.5 rounded-full border border-border bg-background px-3 py-2.5 text-xs font-bold text-foreground/80 hover:bg-secondary";
  const icon = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";

  const pick = () => {
    setError(null);
    setDone(null);
    input.current?.click();
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // عشان لو اختار نفس الملف تاني يشتغل
    if (!file) return;
    setReading(true);
    setError(null);
    setDone(null);
    try {
      const text = await file.text();
      const parsed = parseLogFile(text);
      if (!parsed.ok) {
        setError(parsed.error);
      } else {
        setPending({ log: parsed.log, stats: parsed.stats, local: logStats(getLog()) });
      }
    } catch {
      setError(lang === "ar" ? "مش عارفين نقرا الملف ده." : "Could not read that file.");
    } finally {
      setReading(false);
    }
  };

  const run = (mode: "merge" | "replace") => {
    if (!pending) return;
    setBusy(true);
    const before = pending.local.days;
    const next = applyImportedLog(pending.log, mode);
    const after = logStats(next).days;
    scheduleStatsPush();
    onImported?.(next);
    setBusy(false);
    setPending(null);
    const added = Math.max(0, after - before);
    setDone(
      mode === "replace"
        ? (lang === "ar" ? `اترجّع ${daysLabel(after, lang)} ✓` : `Restored ${daysLabel(after, lang)} ✓`)
        : added > 0
          ? (lang === "ar" ? `اتضاف ${daysLabel(added, lang)} ✓` : `Added ${daysLabel(added, lang)} ✓`)
          : (lang === "ar" ? "كل اللي في الملف موجود عندك خلاص ✓" : "Everything in the file was already here ✓"),
    );
    setTimeout(() => setDone(null), 6000);
  };

  return (
    <>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        onChange={onFile}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      <div className={size === "sm" ? "flex items-center gap-2" : "mt-3 flex items-center gap-2"}>
        <button onClick={() => downloadLogFile()} className={btn}>
          <Download className={icon} />
          {lang === "ar" ? (size === "sm" ? "تصدير" : "تصدير ملف السجلّ") : (size === "sm" ? "Export" : "Export the log file")}
        </button>
        <button onClick={pick} disabled={reading} className={btn}>
          {reading ? <Loader2 className={`${icon} animate-spin`} /> : <Upload className={icon} />}
          {lang === "ar" ? (size === "sm" ? "استرجاع" : "استرجاع من ملف") : (size === "sm" ? "Restore" : "Restore from a file")}
        </button>
      </div>

      {done && (
        <p className="mt-2 flex items-center gap-1 text-[11px] font-bold text-primary">
          <Check className="h-3.5 w-3.5" /> {done}
        </p>
      )}

      {/* رسالة الملف اللي مش مقروء */}
      {error && (
        <Overlay onClose={() => setError(null)}>
          <div className="flex items-center gap-2 text-base font-black text-foreground">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            {lang === "ar" ? "الملف مش سجلّ صلوات" : "That file is not a prayer log"}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{error}</p>
          <button
            onClick={() => setError(null)}
            className="mt-4 w-full rounded-full bg-primary py-2.5 text-sm font-bold text-primary-foreground"
          >
            {lang === "ar" ? "تمام" : "OK"}
          </button>
        </Overlay>
      )}

      {/* رسالة الاسترجاع: ملخّص الملف + تأكيد قبل أي مسح */}
      {pending && (
        <Overlay onClose={() => (busy ? null : setPending(null))}>
          <div className="text-base font-black text-foreground">
            {lang === "ar" ? "استرجاع السجلّ من ملف" : "Restore the log from a file"}
          </div>

          <div className="mt-3 rounded-2xl border border-border bg-background p-3">
            <p className="text-xs leading-relaxed text-foreground">
              {lang === "ar"
                ? <>الملف فيه <b>{daysLabel(pending.stats.days, lang)}</b> فيها <b>{prayersLabel(pending.stats.prayers, lang)}</b>.</>
                : <>The file has <b>{daysLabel(pending.stats.days, lang)}</b> with <b>{prayersLabel(pending.stats.prayers, lang)}</b>.</>}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {lang === "ar"
                ? `من ${niceDate(pending.stats.first, lang)} لـ ${niceDate(pending.stats.last, lang)}`
                : `${niceDate(pending.stats.first, lang)} → ${niceDate(pending.stats.last, lang)}`}
            </p>
            <p className="mt-2 text-[11px] font-bold text-foreground/80">
              {pending.local.days === 0
                ? (lang === "ar" ? "وعلى الجهاز ده مفيش حاجة مسجّلة لسه." : "Nothing is saved on this device yet.")
                : (lang === "ar"
                    ? `وعلى الجهاز ده عندك ${daysLabel(pending.local.days, lang)}.`
                    : `This device already has ${daysLabel(pending.local.days, lang)}.`)}
            </p>
          </div>

          <div className="mt-3 space-y-2">
            <button
              onClick={() => run("merge")}
              disabled={busy}
              className="w-full rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground disabled:opacity-60"
            >
              {pending.local.days === 0
                ? (lang === "ar" ? "استرجع السجلّ" : "Restore the log")
                : (lang === "ar" ? "ضيف اللي مش موجود بس" : "Add only what is missing")}
              <span className="mt-0.5 block text-[10px] font-normal opacity-80">
                {lang === "ar" ? "مش بيشيل أي صلاة مسجّلة عندك" : "Nothing already saved is removed"}
              </span>
            </button>

            {pending.local.days > 0 && (
              <button
                onClick={() => run("replace")}
                disabled={busy}
                className="w-full rounded-2xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm font-bold text-destructive disabled:opacity-60"
              >
                {lang === "ar" ? "استبدل السجلّ اللي على الجهاز" : "Replace what is on this device"}
                <span className="mt-0.5 block text-[10px] font-normal opacity-80">
                  {lang === "ar"
                    ? `هيمسح ${daysLabel(pending.local.days, lang)} اللي هنا ويحطّ اللي في الملف مكانهم`
                    : `Deletes the ${daysLabel(pending.local.days, lang)} here and puts the file in their place`}
                </span>
              </button>
            )}

            <button
              onClick={() => setPending(null)}
              disabled={busy}
              className="w-full rounded-full py-2 text-xs font-bold text-muted-foreground"
            >
              {lang === "ar" ? "إلغاء" : "Cancel"}
            </button>
          </div>
        </Overlay>
      )}
    </>
  );
}

function Overlay({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/40 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-border bg-card p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
