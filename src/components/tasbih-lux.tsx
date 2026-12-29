/**
 * Islamic Botanical Luxury — the two ways of counting on the dhikr screen.
 *
 * Each one is its own object, not a skin of the same widget:
 *   1. a struck medallion with an engraved dial and a gold mark that travels;
 *   2. a small instrument: a glass numeral window and a brass plunger you press.
 *
 * Presentation only. Every piece takes the count the screen already holds and
 * the same tap handler; nothing here reads or writes state, so the counters,
 * the targets and the saved session behave exactly as they did before.
 */
import { Plus } from "lucide-react";

/* ---------------- 1. عداد عادي — the medallion ---------------- */

/**
 * A medallion you press. The bezel is struck brass, the face is recessed
 * emerald, and the dial around the face carries 33 engraved ticks — one per
 * bead of the cycle — with a gold mark that travels to the bead you are on.
 */
export function TasbihRing({
  count,
  target,
  onTap,
}: {
  count: number;
  target: number;
  /** Kept in the signature: the screen passes it and other modes use it. */
  pct?: number;
  onTap: () => void;
}) {
  const TICKS = 33;
  const cycle = count === 0 ? 0 : count % TICKS === 0 ? TICKS : count % TICKS;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  return (
    <div className="mt-5 flex flex-col items-center">
      <button
        onClick={onTap}
        aria-label="Increment dhikr"
        className="dhikr-medallion relative flex h-[230px] w-[230px] items-center justify-center rounded-full transition-transform active:scale-[.985]"
      >
        <span aria-hidden="true" className="dhikr-medallion__bezel absolute inset-0 rounded-full" />
        <span aria-hidden="true" className="dhikr-medallion__face absolute inset-[13px] rounded-full" />
        <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden="true">
          {Array.from({ length: TICKS }).map((_, i) => {
            const a = (i / TICKS) * 360 - 90;
            const lit = i < cycle;
            const r1 = lit ? 78 : 80;
            const r2 = 86;
            return (
              <line
                key={i}
                x1={100 + r1 * Math.cos(rad(a))}
                y1={100 + r1 * Math.sin(rad(a))}
                x2={100 + r2 * Math.cos(rad(a))}
                y2={100 + r2 * Math.sin(rad(a))}
                stroke={lit ? "#E9D49A" : "rgba(248,242,229,.26)"}
                strokeWidth={lit ? 1.7 : 1}
                strokeLinecap="round"
              />
            );
          })}
          {/* the mark that travels around the bezel */}
          <g transform={`rotate(${(cycle / TICKS) * 360} 100 100)`}>
            <path d="M100 6.5 L104 12 L100 17.5 L96 12 Z" fill="#F0DFB2" stroke="#8E6F30" strokeWidth=".6" />
          </g>
        </svg>
        <span className="relative flex flex-col items-center">
          <span dir="ltr" className="dhikr-medallion__count tabular-nums">
            {count}
          </span>
        </span>
      </button>
      <div className="mt-3 text-xs text-muted-foreground" dir="ltr">
        {count} / {target}
      </div>
    </div>
  );
}

/* ---------------- 2. إلكترونية — Eyad's device ---------------- */

/**
 * The electronic counter is Eyad's own design: his ivory shell with the
 * emerald plate behind it, his gold trim, his screen, his big key and his
 * small key. The artwork is used as the shell exactly as he made it, and the
 * live count is drawn on his screen; the two keys are transparent hit areas
 * over the painted keys, so the number goes up on the big one and resets on
 * the small one.
 */
import deviceShell from "@/assets/dhikr/device-shell.png";

export function TasbihDigital({
  count,
  onTap,
  onReset,
  hint,
}: {
  count: number;
  target?: number;
  pct?: number;
  onTap: () => void;
  onReset: () => void;
  hint?: string;
  labels?: { count: string; reset: string };
}) {
  // the window only takes so many digits at this size; longer counts step down
  const digits = String(count).length;
  return (
    <div className="mt-4 flex flex-col items-center">
      <div className="dhikr-device relative w-[232px]">
        <img src={deviceShell} alt="" className="dhikr-device__shell w-full" draggable={false} />

        {/* the live number: his readout typeface, unchanged, set large enough
            to fill the height of his window and pushed to its right edge */}
        <span
          dir="ltr"
          className="dhikr-device__count absolute flex items-center justify-end tabular-nums"
          style={{
            left: "16.1%",
            top: "15.7%",
            width: "69.4%",
            height: "18.9%",
            fontSize: digits <= 2 ? 66 : digits === 3 ? 56 : digits === 4 ? 44 : 34,
          }}
        >
          {count}
        </span>

        {/* his keys, as hit areas */}
        <button
          onClick={onTap}
          aria-label="Increment dhikr"
          className="absolute rounded-full transition-transform active:scale-[.97]"
          style={{ left: "48.2%", top: "61.9%", width: "23.2%", height: "18.5%" }}
        />
        <button
          onClick={onReset}
          aria-label="Reset dhikr"
          className="absolute rounded-full transition-transform active:scale-95"
          style={{ left: "68.2%", top: "49.7%", width: "10.7%", height: "6.8%" }}
        />
      </div>
      {hint && <p className="mt-2 text-center text-[10px] text-muted-foreground">{hint}</p>}
    </div>
  );
}
