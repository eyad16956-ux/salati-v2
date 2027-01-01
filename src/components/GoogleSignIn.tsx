import { useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { oauthRedirectTo } from "@/lib/oauth";

/** شعار جوجل الرسمي (أربع قطع). */
function GoogleMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

type Props = {
  /** مسار الرجوع بعد الدخول جوه التطبيق: "account" أو "" للتطبيق نفسه. */
  redirectPath?: string;
  /** نص الزرار. */
  label?: string;
  /** كلاسات إضافية على الزرار لو الشاشة بتستخدم شكل مختلف. */
  className?: string;
  /** خط فاصل «أو» فوق الزرار — يتقفل لو الصفحة حاطاه بنفسها. */
  divider?: boolean;
  onError?: (message: string) => void;
};

/**
 * الدخول بحساب جوجل عن طريق Supabase OAuth.
 * الحساب الجاي من جوجل بيتعمل له صف profile أوتوماتيك بـtrigger handle_new_user،
 * زي الإيميل بالظبط. تسجيل الإيميل/الباسورد مالوش أي علاقة بالزرار ده.
 */
export function GoogleSignIn({
  redirectPath = "",
  label = "الدخول بجوجل",
  className = "",
  divider = true,
  onError,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setErr(null);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: oauthRedirectTo(redirectPath),
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) throw error;
      // لو نجح، المتصفح بيسيب الصفحة ويروح لجوجل — مفيش حاجة نعملها هنا.
    } catch (e: any) {
      const message =
        e?.message || "تعذّر بدء الدخول بجوجل. جرّب تاني بعد شوية.";
      setErr(message);
      onError?.(message);
      setBusy(false);
    }
  }

  return (
    <div className="w-full">
      {divider && (
        <div className="my-3 flex items-center gap-2 text-[10px] font-bold text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          <span>أو</span>
          <span className="h-px flex-1 bg-border" />
        </div>
      )}
      <button
        type="button"
        onClick={start}
        disabled={busy}
        className={`flex w-full items-center justify-center gap-2 rounded-full border border-border bg-background py-2.5 text-sm font-bold text-foreground transition hover:bg-muted disabled:opacity-60 ${className}`}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleMark />}
        {label}
      </button>
      {err && <p className="mt-2 text-center text-[11px] font-bold text-destructive">{err}</p>}
    </div>
  );
}

export default GoogleSignIn;
