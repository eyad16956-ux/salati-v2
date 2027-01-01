import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getSettings, getLog, streak } from "@/lib/storage";
import { shareMyStreakCard } from "@/lib/share-card";
import { logDayCount, loadSyncMeta, syncLog } from "@/lib/log-sync";
import { LogBackupButtons } from "@/components/LogBackup";
import { GoogleSignIn } from "@/components/GoogleSignIn";
import { AVATARS, Avatar } from "@/lib/social-ui";
import { badgesOf } from "@/lib/badges";
import {
  ArrowRight, Check, CloudCheck, Loader2, LogOut, Mail, KeyRound, RefreshCw,
} from "lucide-react";

export const Route = createFileRoute("/account")({ component: AccountPage });

type Profile = { id: string; username: string; display_name: string | null; avatar_id: string | null; badge_id?: string | null; show_in_community?: boolean | null };
type Step = "signup" | "signin" | "confirm" | "reset" | "recovery";

/** أخطاء Supabase بالإنجليزي — بنقولها بالعربي المفهوم. */
function arabicError(raw: string, lang: "ar" | "en" = "ar"): string {
  const t = (ar: string, en: string) => (lang === "ar" ? ar : en);
  const m = raw || "";
  if (/password should be at least (\d+)/i.test(m)) {
    const n = m.match(/at least (\d+)/i)?.[1] ?? "6";
    return t(`كلمة المرور قصيرة — لازم ${n} حروف على الأقل`, `Password is too short — at least ${n} characters`);
  }
  if (/already registered|already been registered|user already exists/i.test(m))
    return t("الإيميل ده معمول بيه حساب قبل كده — جرّب تسجيل الدخول", "That email already has an account — sign in instead");
  if (/invalid login credentials/i.test(m))
    return t("الإيميل أو كلمة المرور غلط", "Wrong email or password");
  if (/email not confirmed/i.test(m))
    return t("لازم تأكّد الإيميل الأول — افتح الإيميل ودوس على الرابط", "Confirm your email first — open the email and tap the link");
  if (/invalid format|unable to validate email/i.test(m))
    return t("الإيميل مش مكتوب صح", "That email doesn't look right");
  if (/for security purposes.*?(\d+) seconds/i.test(m)) {
    const n = m.match(/(\d+) seconds/i)?.[1] ?? "30";
    return t(`استنى ${n} ثانية وجرّب تاني`, `Wait ${n} seconds and try again`);
  }
  if (/rate limit|too many requests/i.test(m))
    return t("محاولات كتير في وقت قصير، استنى شوية", "Too many attempts, wait a moment");
  if (/failed to fetch|network/i.test(m))
    return t("مفيش اتصال بالإنترنت", "No internet connection");
  return m || t("حصل خطأ، جرّب تاني", "Something went wrong");
}

function AccountPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<any>(null);
  const [me, setMe] = useState<Profile | null>(null);
  const [days, setDays] = useState(0);
  const refreshLogCount = () => { setDays(logDayCount(getLog())); setLastSync(loadSyncMeta().lastPush); };
  const [lastSync, setLastSync] = useState<string | undefined>(undefined);
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    try { document.documentElement.classList.toggle("dark", !!getSettings().dark); } catch {}
    setDays(logDayCount(getLog()));
    setLastSync(loadSyncMeta().lastPush);
  }, []);

  useEffect(() => {
    let cancel = false;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (cancel) return;
      setSession(data.session);
      setReady(true);
    })();
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      if (event === "SIGNED_IN") setRecovery(false);
    });
    return () => { cancel = true; sub.subscription.unsubscribe(); };
  }, []);

  const uid = session?.user?.id;

  useEffect(() => {
    if (!uid) { setMe(null); return; }
    let cancel = false;
    (async () => {
      const { data } = await supabase.from("profiles")
        .select("id, username, display_name, avatar_id, badge_id, show_in_community").eq("id", uid).maybeSingle();
      if (!cancel) setMe((data as any) || null);
      const r = await syncLog();
      if (!cancel) { setDays(logDayCount(r.log)); setLastSync(loadSyncMeta().lastPush); }
    })();
    return () => { cancel = true; };
  }, [uid]);

  return (
    <div className="min-h-screen bg-background pb-10" dir="rtl">
      <header className="sticky top-0 z-10 border-b border-border bg-card/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between">
          <button onClick={() => navigate({ to: "/" })} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-accent">
            <ArrowRight className="h-4 w-4" />
          </button>
          <h1 className="text-base font-black text-foreground">حسابي</h1>
          <div className="w-9" />
        </div>
      </header>

      <main className="mx-auto max-w-md space-y-3 p-4">
        {!ready ? (
          <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : recovery ? (
          <RecoveryForm onDone={() => setRecovery(false)} />
        ) : session ? (
          <SignedIn
            me={me}
            email={session.user?.email ?? ""}
            days={days}
            lastSync={lastSync}
            onLogChanged={refreshLogCount}
            onSaved={(patch) => setMe((p) => ({ ...(p as Profile), ...patch }))}
            onSignOut={async () => { await supabase.auth.signOut(); navigate({ to: "/" }); }}
          />
        ) : (
          <Guest days={days} onLogChanged={refreshLogCount} />
        )}
      </main>
    </div>
  );
}

/* ---------------- Guest: sign up / sign in / confirm / reset ---------------- */
function Guest({ days, onLogChanged }: { days: number; onLogChanged?: () => void }) {
  const [step, setStep] = useState<Step>("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);

  const redirectTo = typeof window !== "undefined"
    ? `${window.location.origin}${import.meta.env.BASE_URL}account`
    : undefined;

  useEffect(() => {
    if (resendIn <= 0) return;
    const id = setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [resendIn]);

  // لو رجع من رابط التأكيد، الجلسة بتتفتح لوحدها والشاشة بتتغيّر
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null); setOk(null);
    try {
      if (step === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email, password, options: { emailRedirectTo: redirectTo },
        });
        if (error) throw error;
        if (data.session) return; // التسجيل فتح جلسة على طول
        setStep("confirm"); setResendIn(30);
      } else if (step === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else if (step === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
        if (error) throw error;
        setOk("بعتنالك رابط على الإيميل. افتحه وحدّد كلمة مرور جديدة.");
      }
    } catch (err: any) {
      setMsg(arabicError(err?.message || ""));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (resendIn > 0) return;
    setBusy(true); setMsg(null); setOk(null);
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: redirectTo } });
      if (error) throw error;
      setOk("بعتنالك إيميل تاني."); setResendIn(30);
    } catch (err: any) {
      setMsg(arabicError(err?.message || ""));
    } finally { setBusy(false); }
  };

  if (step === "confirm") {
    return (
      <>
        <div className="rounded-3xl border border-primary/30 bg-primary/5 p-5 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15">
            <Mail className="h-6 w-6 text-primary" />
          </div>
          <div className="text-base font-black text-foreground">افتح إيميلك</div>
          <p className="mt-1 text-[12px] leading-relaxed text-foreground/80">
            بعتنا رابط تأكيد على <span dir="ltr" className="font-bold">{email}</span>.
            افتحه ودوس على الرابط، والشاشة دي هتكمّل لوحدها.
          </p>
          <div className="mt-3 flex items-center justify-center gap-1 text-[11px] text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" /> مستنيين التأكيد…
          </div>
          {ok && <p className="mt-2 text-[11px] font-bold text-primary">{ok}</p>}
          {msg && <p className="mt-2 text-[11px] font-bold text-destructive">{msg}</p>}
          <button onClick={resend} disabled={busy || resendIn > 0}
            className="mt-3 flex w-full items-center justify-center gap-1 rounded-full border border-border bg-background py-2 text-xs font-bold text-foreground/80 disabled:opacity-50">
            <RefreshCw className="h-3.5 w-3.5" />
            {resendIn > 0 ? `إعادة الإرسال بعد ${resendIn}` : "ابعته تاني"}
          </button>
          <button onClick={() => { setStep("signin"); setMsg(null); setOk(null); }}
            className="mt-2 w-full py-1 text-[11px] text-muted-foreground">
            أكّدت خلاص؟ سجّل الدخول
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="rounded-3xl border border-gold/30 surface-gold p-4">
        <div className="flex items-center gap-2 text-sm font-black text-foreground">
          <CloudCheck className="h-4 w-4 text-gold" /> ليه تعمل حساب؟
        </div>
        <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-foreground/80">
          <li>• من غير حساب: سجلّ صلواتك وحديقتك على الجهاز ده بس ({days} يوم مسجّل).</li>
          <li>• بحساب: نفس الحاجة بتتحفظ على حسابك، ولو غيّرت الموبايل بترجع تاني.</li>
          <li>• الحساب اختياري — التطبيق شغال كامل من غيره.</li>
        </ul>
      </div>

      <div className="rounded-3xl border border-border bg-card p-4">
        <div className="mb-3 flex gap-1 rounded-full bg-muted p-1 text-xs font-bold">
          {([["signup", "حساب جديد"], ["signin", "تسجيل الدخول"]] as const).map(([m, label]) => (
            <button key={m} onClick={() => { setStep(m); setMsg(null); setOk(null); }}
              className={`flex-1 rounded-full px-3 py-1.5 ${step === m ? "bg-card text-primary shadow" : "text-muted-foreground"}`}>
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-2">
          <label className="block">
            <span className="text-[10px] font-bold text-muted-foreground">البريد الإلكتروني</span>
            <div className="mt-1 flex items-center gap-2 rounded-xl border border-border bg-background px-3">
              <Mail className="h-3.5 w-3.5 text-muted-foreground" />
              <input value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" type="email" required
                autoComplete="email" placeholder="you@example.com"
                className="w-full bg-transparent py-2.5 text-sm outline-none" />
            </div>
          </label>
          {step !== "reset" && (
            <label className="block">
              <span className="text-[10px] font-bold text-muted-foreground">كلمة المرور</span>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-border bg-background px-3">
                <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
                <input value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" type="password" required
                  autoComplete={step === "signup" ? "new-password" : "current-password"} placeholder="••••••••"
                  className="w-full bg-transparent py-2.5 text-sm outline-none" />
              </div>
            </label>
          )}

          {msg && <p className="text-[11px] font-bold text-destructive">{msg}</p>}
          {ok && <p className="text-[11px] font-bold text-primary">{ok}</p>}

          <button type="submit" disabled={busy}
            className="mt-1 w-full rounded-full bg-primary py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-60">
            {busy ? "..." : step === "signup" ? "أنشئ الحساب" : step === "signin" ? "سجّل الدخول" : "ابعت رابط الاستعادة"}
          </button>
        </form>

        {step !== "reset" && <GoogleSignIn redirectPath="account" onError={(m) => setMsg(m)} />}

        {step === "signin" && (
          <button onClick={() => { setStep("reset"); setMsg(null); setOk(null); }}
            className="mt-2 w-full py-1 text-[11px] font-bold text-primary">
            نسيت كلمة المرور؟
          </button>
        )}
        {step === "reset" && (
          <button onClick={() => { setStep("signin"); setMsg(null); setOk(null); }}
            className="mt-2 w-full py-1 text-[11px] text-muted-foreground">
            رجوع لتسجيل الدخول
          </button>
        )}
      </div>

      <div className="rounded-3xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-medium text-foreground">نسخة من سجلّ الصلوات</div>
            <div className="text-[11px] text-muted-foreground">{days} يوم · ملف تحتفظ بيه</div>
          </div>
          <LogBackupButtons lang="ar" size="sm" onImported={onLogChanged} />
        </div>
      </div>
    </>
  );
}

/* ---------------- New password after the recovery link ---------------- */
function RecoveryForm({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { setMsg(arabicError(error.message)); return; }
    onDone();
  };

  return (
    <form onSubmit={save} className="rounded-3xl border border-border bg-card p-5">
      <div className="text-base font-black text-foreground">كلمة مرور جديدة</div>
      <p className="mt-1 text-[11px] text-muted-foreground">اختار كلمة مرور جديدة لحسابك.</p>
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-border bg-background px-3">
        <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
        <input value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" type="password" required
          autoComplete="new-password" placeholder="••••••••" className="w-full bg-transparent py-2.5 text-sm outline-none" />
      </div>
      {msg && <p className="mt-2 text-[11px] font-bold text-destructive">{msg}</p>}
      <button type="submit" disabled={busy}
        className="mt-3 w-full rounded-full bg-primary py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-60">
        {busy ? "..." : "احفظ كلمة المرور"}
      </button>
    </form>
  );
}

/* ---------------- Signed in ---------------- */
function SignedIn({
  me, email, days, lastSync, onSaved, onSignOut, onLogChanged,
}: {
  me: Profile | null; email: string;
  days: number; lastSync?: string; onLogChanged?: () => void;
  onSaved: (patch: { display_name?: string; avatar_id?: string; show_in_community?: boolean }) => void;
  onSignOut: () => void;
}) {
  const [name, setName] = useState(me?.display_name ?? "");
  const [avatar, setAvatar] = useState(me?.avatar_id ?? "emerald");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [visible, setVisible] = useState(me?.show_in_community !== false);
  const [cardMsg, setCardMsg] = useState<string | null>(null);
  const [cardBusy, setCardBusy] = useState(false);

  useEffect(() => { setVisible(me?.show_in_community !== false); }, [me?.show_in_community]);

  const shareCard = async () => {
    if (cardBusy) return;
    setCardBusy(true);
    setCardMsg(null);
    const log = getLog();
    const result = await shareMyStreakCard(streak(log), logDayCount(log));
    setCardBusy(false);
    setCardMsg(
      result === "shared" ? "تمت المشاركة." :
      result === "downloaded" ? "الصورة اتنزلت على جهازك." :
      "متعذّر المشاركة، جرّب تاني.",
    );
  };

  const toggleVisible = async () => {
    const next = !visible;
    setVisible(next);
    const { error } = await (supabase as any).from("profiles")
      .update({ show_in_community: next }).eq("id", me?.id);
    if (error) { setVisible(!next); return; }
    onSaved({ show_in_community: next });
  };

  useEffect(() => {
    setName(me?.display_name ?? "");
    setAvatar(me?.avatar_id ?? "emerald");
  }, [me?.display_name, me?.avatar_id]);

  const save = async () => {
    const v = name.trim();
    if (v.length < 2 || v.length > 20) return;
    setBusy(true);
    const { error } = await (supabase as any).from("profiles")
      .update({ display_name: v, avatar_id: avatar }).eq("id", me?.id);
    setBusy(false);
    if (error) return;
    onSaved({ display_name: v, avatar_id: avatar });
    setSaved(true); setTimeout(() => setSaved(false), 1800);
  };

  const stamp = lastSync
    ? new Date(lastSync).toLocaleString("ar-EG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <>
      <div className="rounded-3xl border border-border bg-card p-5">
        <div className="flex items-center gap-3">
          <Avatar person={{ display_name: me?.display_name, username: me?.username, avatar_id: avatar }} size={52} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-base font-black text-foreground">
              {me?.display_name || (me?.username ? `@${me.username}` : "حسابك")}
            </div>
            <div className="truncate text-[11px] text-muted-foreground" dir="ltr">{email}</div>
          </div>
        </div>

        {badgesOf(me?.badge_id).length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {badgesOf(me?.badge_id).map((b) => (
              <span key={b.id} className="rounded-full px-2 py-1 text-[10px] font-bold"
                style={{ background: `${b.tint}22`, color: b.tint }}>{b.ar}</span>
            ))}
          </div>
        )}

        <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-muted/60 px-3 py-2 text-[11px] text-foreground/80">
          <CloudCheck className="h-3.5 w-3.5 text-primary" />
          <span>{days} يوم محفوظ في حسابك</span>
          {stamp && <span className="text-muted-foreground">· آخر نسخة {stamp}</span>}
        </div>
      </div>

      <div className="rounded-3xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-medium text-foreground">الظهور في المجتمع العام</div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
              {visible
                ? "اسمك وصورتك وسلسلتك بيبانوا في لوحة المجتمع العام. لو مش عايز، اقفله — المجتمع الخاص مع صحابك شغال عادي."
                : "مخفي من المجتمع العام بس. المجتمع الخاص مع صحابك شغال زي ما هو، وأصدقاؤك لسه بيشوفوك ويتنافسوا معاك."}
            </p>
          </div>
          <button role="switch" aria-checked={visible} aria-label="الظهور في المجتمع العام" onClick={toggleVisible}
            className="relative h-6 w-11 shrink-0 rounded-full transition-colors"
            style={{ background: visible ? "var(--primary)" : "var(--muted)" }}>
            <span className="absolute top-0.5 h-5 w-5 rounded-full bg-card shadow transition-all"
              style={{ [visible ? "left" : "right"]: 2 } as React.CSSProperties} />
          </button>
        </div>
      </div>

      <div className="rounded-3xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-medium text-foreground">كارت سلسلتك</div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
              صورة جاهزة فيها سلسلتك واسمك — تشاركها في ستوري أو تبعتها لصاحبك.
            </p>
          </div>
          <button onClick={shareCard} disabled={cardBusy}
            className="shrink-0 rounded-full bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-foreground disabled:opacity-60">
            {cardBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "مشاركة"}
          </button>
        </div>
        {cardMsg && <p className="mt-2 text-[11px] font-bold text-muted-foreground">{cardMsg}</p>}
      </div>

      <div className="rounded-3xl border border-border bg-card p-4">
        <div className="text-sm font-bold text-foreground">الاسم والصورة</div>
        <p className="mt-0.5 text-[11px] text-muted-foreground">ده اللي بيظهر لأصدقائك في المجتمع.</p>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="اكتب اسمك هنا"
          className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary" />
        <div className="mt-3 flex justify-between gap-2">
          {AVATARS.map((a) => (
            <button key={a.id} onClick={() => setAvatar(a.id)} aria-label={a.id}
              className="flex h-9 w-9 items-center justify-center rounded-full"
              style={{
                background: a.bg, color: a.fg,
                boxShadow: avatar === a.id ? `0 0 0 2.5px var(--primary), inset 0 0 0 1.5px ${a.ring}` : `inset 0 0 0 1.5px ${a.ring}`,
              }}>
              <span className="text-sm font-black">{(name.trim()[0] || "؟").toUpperCase()}</span>
            </button>
          ))}
        </div>
        <button onClick={save} disabled={busy || name.trim().length < 2}
          className="mt-3 flex w-full items-center justify-center gap-1 rounded-full bg-primary py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50">
          {saved ? <><Check className="h-4 w-4" /> اتحفظ</> : busy ? "..." : "احفظ"}
        </button>
      </div>

      <div className="rounded-3xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-medium text-foreground">نسخة من سجلّ الصلوات</div>
            <div className="text-[11px] text-muted-foreground">{days} يوم · ملف تحتفظ بيه</div>
          </div>
          <LogBackupButtons lang="ar" size="sm" onImported={onLogChanged} />
        </div>
      </div>

      <button onClick={onSignOut}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card py-3 text-sm font-bold text-destructive">
        <LogOut className="h-4 w-4" /> تسجيل الخروج
      </button>

      <p className="px-2 text-center text-[10px] leading-relaxed text-muted-foreground">
        سجلّك وحديقتك على الجهاز ده زي ما هما. لو خرجت، التطبيق بيكمل شغال، والحاجة اللي على حسابك بتفضل محفوظة.
      </p>
    </>
  );
}
