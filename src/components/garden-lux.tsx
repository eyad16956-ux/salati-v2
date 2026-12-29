/**
 * Islamic Botanical Luxury — presentation pieces for the garden screen.
 * Pure SVG/CSS decoration: no browser APIs, no state, safe for SSR.
 */
import type { ReactNode } from "react";
import seedArt from "@/assets/flowers/tile/stage-1-seed-160.png";
import sproutArt from "@/assets/flowers/tile/stage-2-sprout-160.png";
import budArt from "@/assets/flowers/tile/stage-3-bud-160.png";

/* ---------------- pointed mihrab arch ---------------- */

/**
 * A pointed arch drawn in gold with two leaves on its shoulders. Whatever is
 * passed as children sits inside the arch opening (the app mark, or a growth
 * plate), so the same frame works at header and hero sizes.
 */
export function MihrabArch({
  className = "",
  children,
  gold = "var(--gold)",
  wash = "var(--card)",
}: {
  className?: string;
  children?: ReactNode;
  gold?: string;
  wash?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <div
        aria-hidden="true"
        className="absolute inset-x-[17%] bottom-[3%] top-[17%] overflow-hidden"
        style={{
          borderRadius: "48% 48% 10px 10px / 34% 34% 10px 10px",
          background: `radial-gradient(120% 100% at 50% 0%, ${wash} 0%, color-mix(in srgb, ${wash} 90%, var(--gold)) 100%)`,
          boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--gold) 35%, transparent)",
        }}
      >
        {children}
      </div>
      <svg viewBox="0 0 100 130" className="relative h-full w-full" fill="none" aria-hidden="true">
        {/* arch, outer + inner hairline */}
        <path d="M10 127 L10 60 C 10 38 26 20 50 12 C 74 20 90 38 90 60 L90 127" stroke={gold} strokeWidth="1.5" strokeLinecap="round" opacity=".95" />
        <path d="M15 125 L15 61 C 15 41 29 25 50 18 C 71 25 85 41 85 61 L85 125" stroke={gold} strokeWidth=".6" strokeLinecap="round" opacity=".5" />
        {/* finial */}
        <circle cx="50" cy="6.5" r="2.2" stroke={gold} strokeWidth="1" opacity=".8" />
        <path d="M50 9.4 L50 12" stroke={gold} strokeWidth="1" opacity=".8" />
        {/* shoulder leaves */}
        <path d="M10 74 C 3 70 0.5 61 2 52 C 8 57 11 65 10 74 Z" fill={gold} opacity=".32" />
        <path d="M90 74 C 97 70 99.5 61 98 52 C 92 57 89 65 90 74 Z" fill={gold} opacity=".32" />
        <path d="M10 96 C 4.5 93 2.5 87 3.5 81 C 8 84.5 10 90 10 96 Z" fill={gold} opacity=".2" />
        <path d="M90 96 C 95.5 93 97.5 87 96.5 81 C 92 84.5 90 90 90 96 Z" fill={gold} opacity=".2" />
      </svg>
    </div>
  );
}

/* ---------------- gold hairline rule with a diamond ---------------- */

export function LuxRule({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`flex items-center gap-2 ${className}`}>
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[color-mix(in_srgb,var(--gold)_60%,transparent)]" />
      <span className="h-1.5 w-1.5 rotate-45 border border-[color-mix(in_srgb,var(--gold)_70%,transparent)]" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[color-mix(in_srgb,var(--gold)_60%,transparent)]" />
    </span>
  );
}

/* ---------------- elegant lock (no grey padlock) ---------------- */

/** A gold keyhole medallion, used on locked flower plates instead of a padlock icon. */
export function LockOrnament({ className = "" }: { className?: string }) {
  return (
    <span className={`lux-lock ${className}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" className="h-full w-full">
        <path
          d="M12 5.6 C 14.4 5.6 16.1 7.3 16.1 9.6 L16.1 12.2 L7.9 12.2 L7.9 9.6 C 7.9 7.3 9.6 5.6 12 5.6 Z"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
        <rect x="7.4" y="12" width="9.2" height="6.4" rx="2" fill="currentColor" opacity=".9" />
        <circle cx="12" cy="14.7" r="1.05" fill="var(--card)" />
        <path d="M12 15.2 L12 17" stroke="var(--card)" strokeWidth="1" strokeLinecap="round" />
      </svg>
    </span>
  );
}

/* ---------------- growth strip: seed → sprout → bud → bloom ---------------- */

/**
 * Four plates in a row, joined by a gold thread. The plate for the garden's
 * current stage is ringed; stages not reached yet are dimmed. Labels come from
 * the stage name already on screen, so nothing here invents copy.
 */
export function GrowthStrip({
  stage,
  bloomSrc,
  label,
}: {
  stage: number;
  bloomSrc: string;
  label: string;
}) {
  const steps = [1, 2, 3, 4];
  const active = Math.min(4, Math.max(1, stage));
  return (
    <div className="relative px-4 pb-4 pt-3">
      <span aria-hidden="true" className="absolute inset-x-9 top-[38px] h-px bg-[color-mix(in_srgb,var(--gold)_45%,transparent)]" />
      <ol className="relative flex items-end justify-between gap-1" aria-label={label}>
        {steps.map((n) => {
          const reached = n <= active;
          const current = n === active;
          const src = n === 4 ? bloomSrc : undefined;
          return (
            <li key={n} className="flex flex-1 flex-col items-center gap-1.5">
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-full transition-all ${
                  current
                    ? "bg-[var(--card)] ring-2 ring-[color-mix(in_srgb,var(--gold)_85%,transparent)] shadow-[0_6px_16px_-8px_rgba(7,63,50,.55)]"
                    : "bg-[color-mix(in_srgb,var(--card)_70%,var(--secondary))] ring-1 ring-[color-mix(in_srgb,var(--gold)_35%,transparent)]"
                }`}
              >
                <StagePlate n={n} src={src} dim={!reached} />
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function StagePlate({ n, src, dim }: { n: number; src?: string; dim: boolean }) {
  const cls = `h-8 w-8 object-contain ${dim ? "opacity-30 grayscale" : ""}`;
  if (n === 4 && src) return <img src={src} alt="" className={cls} />;
  const art = n === 1 ? seedArt : n === 2 ? sproutArt : budArt;
  return <img src={art} alt="" className={cls} />;
}
