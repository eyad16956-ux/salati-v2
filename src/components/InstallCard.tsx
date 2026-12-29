// كارت «ثبّت التطبيق» — بيظهر بس لما التثبيت يكون متاح فعلاً.
import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { alreadyInstalled, initInstall, installAvailable, promptInstall, subscribeInstall } from "@/lib/install";

const HIDE_KEY = "salah:install-hint:v1";

export function useInstall() {
  const [available, setAvailable] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    initInstall();
    const sync = () => { setAvailable(installAvailable()); setDone(alreadyInstalled()); };
    sync();
    return subscribeInstall(sync);
  }, []);
  return { available: available && !done, installed: done };
}

export function InstallCard({ lang = "ar" }: { lang?: "ar" | "en" }) {
  const { available } = useInstall();
  const [hidden, setHidden] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    try { if (localStorage.getItem(HIDE_KEY)) setHidden(true); } catch {}
  }, []);

  if (!available || hidden) return null;

  const dismiss = () => {
    setHidden(true);
    try { localStorage.setItem(HIDE_KEY, "1"); } catch {}
  };

  return (
    <div className="relative mb-4 overflow-hidden rounded-[26px] border border-[color-mix(in_srgb,var(--gold)_55%,transparent)] bg-[linear-gradient(150deg,#0B513B_0%,#073F32_70%)] p-4 text-[#F8F2E5] shadow-[var(--shadow-card)]">
      <button onClick={dismiss} aria-label={lang === "ar" ? "إغلاق" : "Close"}
        className="absolute end-2.5 top-2.5 rounded-full p-1 text-[#E7D5A8]/70">
        <X className="h-3.5 w-3.5" />
      </button>
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[rgba(198,164,90,.5)] bg-[rgba(248,242,229,.08)]">
          <Download className="h-4 w-4 text-[#E7D5A8]" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold leading-tight">
            {lang === "ar" ? "ثبّت التطبيق" : "Install the app"}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-[#E7D5A8]/85">
            {lang === "ar"
              ? "افتحه من الشاشة الرئيسية زي أي تطبيق، والأذان يوصلك وهو مقفول."
              : "Open it from your home screen like any app, with alerts while it's closed."}
          </p>
        </div>
      </div>
      <button
        onClick={async () => {
          const r = await promptInstall();
          if (r === "unavailable") setMsg(lang === "ar" ? "التثبيت مش متاح من المتصفح ده." : "Install is not available in this browser.");
          else if (r === "accepted") setHidden(true);
        }}
        className="mt-3 w-full rounded-xl bg-[#C6A45A] py-2 text-xs font-bold text-[#073F32]">
        {lang === "ar" ? "ثبّت الآن" : "Install now"}
      </button>
      {msg && <p className="mt-2 text-center text-[10px] text-[#E7D5A8]/80">{msg}</p>}
    </div>
  );
}
