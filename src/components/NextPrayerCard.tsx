import { Loader2 } from "lucide-react";
import { PRAYER_LABELS, PRAYER_NAMES, fmtCountdown, fmtTime, nextPrayer, parseHM, type PrayerName, type Times } from "@/lib/prayer";
import { LeafBlade, LeafSpray } from "@/components/botanical";
import { IslamicOrnament, Lantern, MosqueAndCrescent } from "@/components/ramadan-art";

/** نسبة الوقت اللي فات بين الصلاة اللي قبل والصلاة الجاية. */
function windowProgress(times: Times, nextName: PrayerName, now: Date): number {
  const idx = PRAYER_NAMES.indexOf(nextName);
  const prevName: PrayerName = idx > 0 ? PRAYER_NAMES[idx - 1] : "Isha";
  const prevAt = new Date(now);
  const p = parseHM(times[prevName]);
  prevAt.setHours(p.h, p.m, 0, 0);
  if (idx === 0) prevAt.setDate(prevAt.getDate() - 1); // الفجر: اللي قبلها عشاء امبارح
  const n = parseHM(times[nextName]);
  const nextAt = new Date(now);
  nextAt.setHours(n.h, n.m, 0, 0);
  const span = nextAt.getTime() - prevAt.getTime();
  if (span <= 0) return 0;
  return Math.max(0, Math.min(1, (now.getTime() - prevAt.getTime()) / span));
}

/**
 * كارت الصلاة القادمة — نفس الكارت اللي في الرئيسية.
 * في الوضع الرمضاني بيلبس بنفسجي ودهبي مع جامع وهلال، لكن نفس المكان
 * ونفس المقاسات ونفس العدّاد الحقيقي.
 */
export function NextPrayerCard({
  times,
  now,
  lang,
  loading = false,
  ramadan = false,
}: {
  times: Times | null;
  now: Date;
  lang: "ar" | "en";
  loading?: boolean;
  ramadan?: boolean;
}) {
  const next = times ? nextPrayer(times, now) : null;

  if (!ramadan) {
    return (
      <div className="relative overflow-hidden rounded-3xl p-7 text-center text-primary-foreground shadow-[var(--shadow-glow)]"
           style={{ background: "var(--gradient-primary)" }}>
        <LeafBlade className="pointer-events-none absolute -right-8 -top-8 h-28 w-28" fill="#FDF7E7" opacity={0.13} />
        <LeafSpray className="pointer-events-none absolute -bottom-10 -left-8 h-32 w-32" opacity={0.18} />
        <svg aria-hidden="true" viewBox="0 0 220 60" preserveAspectRatio="none" fill="none"
             className="pointer-events-none absolute bottom-0 left-0 h-12 w-44 opacity-60">
          <path d="M0 40 C 60 22 140 30 220 52" stroke="#C9A44D" strokeWidth="1.4" opacity=".5" />
        </svg>
        <div className="relative">
          <div className="text-xs uppercase tracking-widest opacity-80">
            {lang === "ar" ? "الصلاة القادمة" : "Next prayer"}
          </div>
          {loading ? (
            <div className="my-6 flex justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>
          ) : next ? (
            <>
              <div className="mt-2 text-3xl font-black">{PRAYER_LABELS[next.name][lang]}</div>
              <div className="mt-3 font-mono text-5xl font-bold tracking-wider tabular-nums">{fmtCountdown(next.remainingMs)}</div>
              <div className="mt-2 text-xs opacity-80">
                {lang === "ar" ? "باقي على الصلاة" : "Remaining"} • {fmtTime(times![next.name], lang)}
              </div>
            </>
          ) : (
            <div className="my-6 text-sm opacity-80">—</div>
          )}
        </div>
      </div>
    );
  }

  /* ---------------- Ramadan dress ---------------- */
  const progress = next && times ? windowProgress(times, next.name, now) : 0;
  const nameAr = next ? PRAYER_LABELS[next.name].ar : "";
  return (
    <div className="ram-card ramadan-fade p-6 text-center" dir={lang === "ar" ? "rtl" : "ltr"}>
      <IslamicOrnament className="pointer-events-none absolute -right-6 -top-8 h-40 w-40" opacity={0.13} />
      <Lantern className="pointer-events-none absolute -left-1 -top-1 h-16 w-8 opacity-90" />
      <MosqueAndCrescent className="pointer-events-none absolute -bottom-1 left-0 h-24 w-44 opacity-95" />

      <div className="relative">
        <div className="text-[11px] font-bold tracking-[.18em]" style={{ color: "var(--ram-gold-light)" }}>
          {lang === "ar" ? "الصلاة القادمة" : "NEXT PRAYER"}
        </div>
        {loading ? (
          <div className="my-6 flex justify-center"><Loader2 className="h-8 w-8 animate-spin" style={{ color: "var(--ram-gold-light)" }} /></div>
        ) : next ? (
          <>
            <div className="mt-1 text-4xl font-black" style={{ color: "var(--ram-gold-light)" }}>
              {lang === "ar" ? nameAr : PRAYER_LABELS[next.name].en}
            </div>
            <div className="mt-3 flex items-center justify-center gap-2 font-mono text-[34px] font-black tabular-nums" style={{ color: "#FBF5EA" }}>
              <span className="text-lg opacity-80" aria-hidden="true">◷</span>
              <span dir="ltr">{fmtCountdown(next.remainingMs)}</span>
            </div>
            <div className="mt-1 text-[11.5px]" style={{ color: "rgba(251,245,234,.78)" }}>
              {lang === "ar"
                ? `متبقي على أذان ${nameAr} — ${fmtTime(times![next.name], lang)}`
                : `${PRAYER_LABELS[next.name].en} at ${fmtTime(times![next.name], lang)}`}
            </div>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full ram-track">
              <div className="h-full rounded-full ram-fill transition-[width] duration-700" style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
          </>
        ) : (
          <div className="my-6 text-sm" style={{ color: "rgba(251,245,234,.8)" }}>—</div>
        )}
      </div>
    </div>
  );
}

/** صف الصلوات الخمس الأفقي — النسخة الرمضانية من صف الصلوات. */
export function RamadanPrayerStrip({ times, now, lang, log, today, onToggle }: {
  times: Times | null;
  now: Date;
  lang: "ar" | "en";
  log: Record<string, Partial<Record<PrayerName, boolean>>>;
  today: string;
  onToggle: (p: PrayerName) => void;
}) {
  if (!times) return null;
  const next = nextPrayer(times, now);
  const icons: Record<PrayerName, string> = { Fajr: "☀", Dhuhr: "◐", Asr: "◑", Maghrib: "◒", Isha: "☾" };
  return (
    <div className="rounded-3xl border p-2" style={{ background: "var(--card)", borderColor: "color-mix(in srgb, var(--ram-gold) 40%, var(--border))" }}>
      <div className="flex items-stretch justify-between gap-1" dir="ltr">
        {[...PRAYER_NAMES].reverse().map((p) => {
          const active = next.name === p;
          const done = !!log[today]?.[p];
          return (
            <button
              key={p}
              onClick={() => onToggle(p)}
              aria-label={`${PRAYER_LABELS[p][lang]}${done ? " ✓" : ""}`}
              className="flex flex-1 flex-col items-center gap-0.5 rounded-2xl px-1 py-2 transition-colors"
              style={active
                ? { background: "var(--ram-lav)", border: "1px solid color-mix(in srgb, var(--ram-gold) 55%, transparent)" }
                : { border: "1px solid transparent" }}
            >
              <span className="text-[13px] leading-none" style={{ color: active ? "var(--ram-on-lav)" : "var(--ram-gold)" }} aria-hidden="true">{icons[p]}</span>
              <span className="text-[11px] font-bold" style={{ color: active ? "var(--ram-on-lav)" : "var(--muted-foreground)" }}>
                {PRAYER_LABELS[p][lang]}
              </span>
              <span className="font-mono text-[12px] font-black tabular-nums" dir="ltr" style={{ color: active ? "var(--ram-on-lav)" : "var(--foreground)" }}>
                {fmtTime(times[p], lang).replace(/\s?(ص|م|AM|PM)/, "")}
              </span>
              <span className="text-[9px] font-bold" style={{ color: done ? "var(--ram-gold-ink)" : "transparent" }}>✓</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
