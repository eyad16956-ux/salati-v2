/* رسومات الوضع الرمضاني — كلها SVG خفيفة، مفيش صور ولا مكتبات.
 * نفس أسلوب خطوط الموقع (خطوط رفيعة، هلال، فانوس، قبة وجامع). */

/** هلال بسيط. */
export function Crescent({ className = "", fill = "var(--ram-gold-light)", opacity = 1 }: { className?: string; fill?: string; opacity?: number }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true" style={{ opacity }}>
      <path
        d="M44.5 8.5a24 24 0 1 0 0 47 20.5 20.5 0 0 1 0-47Z"
        fill={fill}
      />
    </svg>
  );
}

/** فانوس رمضان — سلسلة + جسم + إضاءة. */
export function Lantern({ className = "", opacity = 1 }: { className?: string; opacity?: number }) {
  return (
    <svg viewBox="0 0 48 92" className={className} fill="none" aria-hidden="true" style={{ opacity }}>
      <path d="M24 0v14" stroke="var(--ram-gold)" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M18 18h12l2 5H16l2-5Z" fill="var(--ram-gold)" opacity=".9" />
      <rect x="15" y="23" width="18" height="3.2" rx="1.4" fill="var(--ram-gold)" />
      <path d="M16.5 26.5h15l2.5 30h-20l2.5-30Z" fill="var(--ram-gold-light)" opacity=".22" />
      <path d="M16.5 26.5h15l2.5 30h-20l2.5-30Z" stroke="var(--ram-gold)" strokeWidth="1.2" />
      <path d="M24 32v18" stroke="var(--ram-gold)" strokeWidth=".9" opacity=".65" />
      <path d="M19 30.5c0 8 2 15 5 23M29 30.5c0 8-2 15-5 23" stroke="var(--ram-gold)" strokeWidth=".8" opacity=".45" />
      <circle cx="24" cy="41" r="4.4" fill="var(--ram-gold-light)" opacity=".55" />
      <path d="M14 56.5h20l-2 4.5H16l-2-4.5Z" fill="var(--ram-gold)" opacity=".9" />
      <path d="M21 61h6l-1 5h-4l-1-5Z" fill="var(--ram-gold)" opacity=".75" />
    </svg>
  );
}

/** جامع بقبة ومآذن + هلال — بيتحط في كارت الصلاة القادمة. */
export function MosqueAndCrescent({ className = "", opacity = 1 }: { className?: string; opacity?: number }) {
  return (
    <svg viewBox="0 0 220 120" className={className} fill="none" aria-hidden="true" style={{ opacity }}>
      {/* هلال */}
      <g fill="var(--ram-gold-light)">
        <path d="M176 18a17 17 0 1 0 0 34 14.4 14.4 0 0 1 0-34Z" opacity=".95" />
        <circle cx="205" cy="16" r="1.5" opacity=".85" />
        <circle cx="194" cy="40" r="1.1" opacity=".7" />
        <circle cx="212" cy="34" r="1" opacity=".6" />
      </g>

      {/* silhouette */}
      <g fill="var(--ram-royal)" opacity=".92">
        {/* far skyline */}
        <g opacity=".55">
          <rect x="4" y="86" width="22" height="34" rx="2" />
          <rect x="30" y="78" width="16" height="42" rx="2" />
          <rect x="120" y="80" width="18" height="40" rx="2" />
          <rect x="186" y="84" width="24" height="36" rx="2" />
        </g>
        {/* left minaret */}
        <rect x="44" y="52" width="7" height="68" rx="2" />
        <rect x="41" y="58" width="13" height="3.4" rx="1.6" />
        <path d="M41 52h13l-6.5-10L41 52Z" />
        {/* main dome */}
        <path d="M70 120V96h8c0-19 11-30 25-30s25 11 25 30h8v24H70Z" />
        <rect x="100" y="58" width="6" height="9" rx="1.6" />
        <circle cx="103" cy="55" r="3.2" />
        {/* second dome */}
        <path d="M140 120v-15h7c0-11 7-18 15-18s15 7 15 18h7v15h-44Z" opacity=".9" />
        {/* right minaret */}
        <rect x="176" y="60" width="7" height="60" rx="2" />
        <rect x="173" y="66" width="13" height="3.4" rx="1.6" />
        <path d="M173 60h13l-6.5-10-6.5 10Z" />
      </g>
    </svg>
  );
}

/** زخرفة إسلامية شفافة — نجوم ثمانية وخطوط متقاطعة. */
export function IslamicOrnament({ className = "", opacity = 0.16 }: { className?: string; opacity?: number }) {
  return (
    <svg viewBox="0 0 240 240" className={className} fill="none" aria-hidden="true" style={{ opacity }}>
      <defs>
        <pattern id="ram-star" width="60" height="60" patternUnits="userSpaceOnUse">
          <g stroke="var(--ram-gold)" strokeWidth="1">
            <path d="M30 6 38 22 54 30 38 38 30 54 22 38 6 30 22 22 30 6Z" />
            <circle cx="30" cy="30" r="3" />
          </g>
        </pattern>
      </defs>
      <rect width="240" height="240" fill="url(#ram-star)" />
    </svg>
  );
}

/** قوس الجامع اللي فوق البانر — بنفس شكل هوية الموقع، بلون رمضان. */
export function RamadanArch({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 390 232" preserveAspectRatio="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ramHero" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4A2F6B" />
          <stop offset="55%" stopColor="#392456" />
          <stop offset="100%" stopColor="#24143F" />
        </linearGradient>
      </defs>
      <path d="M0 112 C 74 44 188 24 390 68 L390 232 L0 232 Z" fill="url(#ramHero)" />
      <path d="M0 112 C 74 44 188 24 390 68" stroke="#B99A53" strokeWidth="1.4" fill="none" opacity=".55" />
    </svg>
  );
}
