import salatiLogo from "@/assets/salati-logo.png";

const COPY = {
  ar: {
    title: "أهلًا بك",
    subtitle: "رفيقك في مواقيت الصلاة، وردك اليومي، وأذكارك، في مكان واحد هادي.",
    primary: "إنشاء حساب",
    secondary: "تسجيل الدخول",
    guest: "كمّل كزائر",
    note: "بيانات صلاتك محفوظة على جهازك لحد ما تسجّل الدخول.",
    langLabel: "اللغة",
  },
  en: {
    title: "Welcome",
    subtitle: "Your companion for prayer times, your daily reading, and dhikr, all in one calm place.",
    primary: "Create account",
    secondary: "Sign in",
    guest: "Continue as guest",
    note: "Your prayer data stays on this device until you sign in.",
    langLabel: "Language",
  },
} as const;

const PALETTE = {
  deep: "#0E3B2E",
  sage: "#7FA98F",
  ivory: "#FDF7E7",
  gold: "#C9A44D",
  muted: "#5A6F64",
};

/**
 * شاشة الترحيب — هوية جديدة (أخضر غامق + عاجي + دهبي)، عربي RTL وإنجليزي LTR.
 * الأزرار بتربط على نظام الـauth الموجود (Supabase) وعلى وضع الزائر الحالي.
 */
export function WelcomeScreen({
  lang,
  onLangChange,
  onSignIn,
  onSignUp,
  onGuest,
}: {
  lang: "ar" | "en";
  onLangChange: (lang: "ar" | "en") => void;
  onSignIn: () => void;
  onSignUp: () => void;
  onGuest: () => void;
}) {
  const t = COPY[lang];
  const rtl = lang === "ar";

  return (
    <div
      className="fixed inset-0 z-[80] overflow-y-auto"
      dir={rtl ? "rtl" : "ltr"}
      style={{
        background: `radial-gradient(120% 90% at 50% -10%, #FFFCF2 0%, ${PALETTE.ivory} 46%, #F8F1DF 100%)`,
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t.title}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[15vh] w-full opacity-60"
        viewBox="0 0 400 320"
        preserveAspectRatio="xMidYMax slice"
        fill="none"
      >
        <path d="M-10 330 C 40 268 96 240 160 232 C 104 276 56 306 -10 330 Z" fill={PALETTE.sage} opacity=".16" />
        <path d="M30 330 C 74 288 118 268 168 262 C 122 296 78 316 30 330 Z" fill={PALETTE.gold} opacity=".10" />
        <g transform="translate(400,0) scale(-1,1)">
          <path d="M-10 330 C 40 268 96 240 160 232 C 104 276 56 306 -10 330 Z" fill={PALETTE.sage} opacity=".16" />
          <path d="M30 330 C 74 288 118 268 168 262 C 122 296 78 316 30 330 Z" fill={PALETTE.gold} opacity=".10" />
        </g>
        <path d="M48 318 C 150 288 250 288 352 318" stroke={PALETTE.gold} strokeOpacity=".22" strokeWidth="1.5" />
      </svg>

      <div
        className="relative mx-auto flex min-h-full w-full max-w-[440px] flex-col px-6"
        style={{
          paddingTop: "calc(env(safe-area-inset-top, 0px) + 18px)",
          paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 24px)",
        }}
      >
        <div className="flex justify-end">
          <div
            className="flex items-center gap-1 rounded-full border p-1 text-[11px] font-bold"
            style={{ borderColor: "rgba(14,59,46,.14)", background: "rgba(255,255,255,.55)" }}
            role="group"
            aria-label={t.langLabel}
          >
            {(["ar", "en"] as const).map((code) => {
              const active = lang === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onLangChange(code)}
                  aria-pressed={active}
                  className="rounded-full px-3 py-1.5 transition-colors"
                  style={{
                    background: active ? PALETTE.deep : "transparent",
                    color: active ? PALETTE.ivory : PALETTE.muted,
                  }}
                >
                  {code === "ar" ? "العربية" : "English"}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-center gap-8">
        <div className="flex flex-col items-center text-center">
          <img
            src={salatiLogo}
            alt={lang === "ar" ? "صلاتك" : "Salati"}
            width={148}
            height={148}
            className="h-[148px] w-[148px] object-contain"
          />
          <h1
            className="mt-12 text-[27px] font-black leading-tight tracking-tight"
            style={{ color: PALETTE.deep }}
          >
            {t.title}
          </h1>
          <div
            className="mt-3 h-[2px] w-14 rounded-full"
            style={{ background: `linear-gradient(90deg, rgba(201,164,77,0) 0%, ${PALETTE.gold} 50%, rgba(201,164,77,0) 100%)` }}
          />
          <p
            className="mt-4 max-w-[300px] text-[13.5px] leading-relaxed"
            style={{ color: PALETTE.muted }}
          >
            {t.subtitle}
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={onSignUp}
            className="h-[52px] w-full rounded-2xl text-[15px] font-bold shadow-[0_16px_34px_-16px_rgba(14,59,46,.55)] transition-transform active:scale-[.99]"
            style={{ background: PALETTE.deep, color: PALETTE.ivory }}
          >
            {t.primary}
          </button>
          <button
            type="button"
            onClick={onSignIn}
            className="h-[52px] w-full rounded-2xl border text-[15px] font-bold transition-colors active:scale-[.99]"
            style={{ borderColor: "rgba(14,59,46,.22)", background: "rgba(255,255,255,.7)", color: PALETTE.deep }}
          >
            {t.secondary}
          </button>
          <button
            type="button"
            onClick={onGuest}
            className="mt-4 h-11 w-full rounded-2xl text-[13px] font-bold transition-colors"
            style={{ color: PALETTE.muted }}
          >
            {t.guest}
          </button>
          <p className="mt-6 text-center text-[11px] leading-relaxed" style={{ color: "#7C8C83" }}>
            {t.note}
          </p>
        </div>
        </div>
      </div>
    </div>
  );
}
