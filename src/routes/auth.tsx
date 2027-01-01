import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ASSISTANT_NAME } from "@/lib/assistant-config";
import salatiLogo from "@/assets/salati-logo.png";
import { Loader2 } from "lucide-react";
import { GoogleSignIn } from "@/components/GoogleSignIn";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>) => ({
    mode: search.mode === "signup" ? ("signup" as const) : undefined,
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { mode: initialMode } = Route.useSearch();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode === "signup" ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/assistant" });
    });
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      if (mode === "signup") {
        const uname = username.trim().toLowerCase();
        if (!/^[a-z0-9_\.]{3,20}$/.test(uname)) {
          throw new Error("اسم المستخدم يجب أن يكون 3-20 حرفاً (أحرف إنجليزية وأرقام و _ فقط)");
        }
        // فحص التفرّد
        const { data: existing } = await supabase.from("profiles").select("id").eq("username", uname).maybeSingle();
        if (existing) throw new Error("اسم المستخدم مستخدم من قبل، جرّب اسماً آخر");
        const { error } = await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}`,
            data: { username: uname },
          },
        });
        if (error) throw error;
        setMsg("تم إنشاء الحساب. إذا طُلب تأكيد البريد فتحقق من صندوقك.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      const { data } = await supabase.auth.getSession();
      if (data.session) navigate({ to: "/" });
    } catch (err: any) {
      const raw = err?.message || "";
      if (/invalid login credentials/i.test(raw)) {
        setMsg("البريد أو كلمة المرور غير صحيحة. تأكد من إنشاء الحساب أولاً من تبويب «حساب جديد».");
      } else if (/email not confirmed/i.test(raw)) {
        setMsg("يلزم تأكيد البريد الإلكتروني قبل الدخول.");
      } else {
        setMsg(raw || "حدث خطأ");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4" dir="rtl">
      <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-xl">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <img
            src={salatiLogo}
            alt="صلاتك"
            width={80}
            height={80}
            className="h-20 w-20 object-contain"
          />
          <h1 className="text-xl font-bold">{ASSISTANT_NAME}</h1>
          <p className="text-xs text-muted-foreground">
            سجّل الدخول لحفظ محادثاتك مع المساعد
          </p>
        </div>

        <div className="mb-4 flex rounded-full bg-muted p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setMode("signin")}
            className={`flex-1 rounded-full px-3 py-2 transition ${mode === "signin" ? "bg-card shadow" : "text-muted-foreground"}`}
          >دخول</button>
          <button
            type="button"
            onClick={() => setMode("signup")}
            className={`flex-1 rounded-full px-3 py-2 transition ${mode === "signup" ? "bg-card shadow" : "text-muted-foreground"}`}
          >حساب جديد</button>
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode === "signup" && (
            <input
              type="text" required minLength={3} maxLength={20} autoComplete="username"
              placeholder="اسم المستخدم (يظهر للآخرين)"
              value={username} onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
            />
          )}
          <input
            type="email" required autoComplete="email" placeholder="البريد الإلكتروني"
            value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
          />
          <input
            type="password" required minLength={6} autoComplete={mode === "signup" ? "new-password" : "current-password"}
            placeholder="كلمة المرور (6 أحرف على الأقل)"
            value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
          />
          <button
            type="submit" disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "signin" ? "دخول" : "إنشاء حساب"}
          </button>
          {msg && <p className="text-center text-xs text-muted-foreground">{msg}</p>}
        </form>

        <GoogleSignIn
          redirectPath=""
          label="الدخول بجوجل"
          className="rounded-xl"
          onError={(m) => setMsg(m)}
        />

        <button
          onClick={() => navigate({ to: "/" })}
          className="mt-4 w-full text-center text-xs text-muted-foreground hover:text-foreground"
        >← العودة للتطبيق</button>
      </div>
    </div>
  );
}