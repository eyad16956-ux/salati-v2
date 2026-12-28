import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, UserPlus, Check, X } from "lucide-react";

export const Route = createFileRoute("/invite/$code")({ component: InvitePage });

function InvitePage() {
  const { code } = Route.useParams();
  const navigate = useNavigate();
  const [state, setState] = useState<"loading" | "no-session" | "self" | "already" | "found" | "added" | "not-found" | "error">("loading");
  const [inviter, setInviter] = useState<{ id: string; username: string } | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      const { data: sess } = await supabase.auth.getSession();
      if (!sess.session) { setState("no-session"); return; }
      const me = sess.session.user.id;

      const { data: prof } = await supabase.from("profiles")
        .select("id, username").eq("invite_code", code.toUpperCase()).maybeSingle();
      if (!prof) { setState("not-found"); return; }
      if (prof.id === me) { setState("self"); return; }
      setInviter(prof);

      const { data: existing } = await supabase.from("friendships")
        .select("id").eq("user_id", me).eq("friend_id", prof.id).maybeSingle();
      if (existing) { setState("already"); return; }

      setState("found");
    })().catch((e) => { setErr(String(e?.message || e)); setState("error"); });
  }, [code]);

  const accept = async () => {
    if (!inviter) return;
    const { data: sess } = await supabase.auth.getSession();
    const me = sess.session!.user.id;
    // كل مستخدم يُنشئ صف اتجاه واحد؛ سياسة القراءة تعرض الصداقة للطرفين
    await supabase.from("friendships").insert({ user_id: me, friend_id: inviter.id });
    setState("added");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4" dir="rtl">
      <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-6 text-center shadow-xl">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
          <UserPlus className="h-8 w-8 text-primary" />
        </div>

        {state === "loading" && <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />}

        {state === "no-session" && (
          <>
            <h1 className="text-lg font-bold">دعوة صداقة</h1>
            <p className="mt-2 text-sm text-muted-foreground">سجّل الدخول لقبول الدعوة</p>
            <button onClick={() => navigate({ to: "/auth" })} className="mt-4 w-full rounded-xl bg-primary py-2.5 text-sm font-bold text-primary-foreground">تسجيل الدخول</button>
          </>
        )}

        {state === "found" && inviter && (
          <>
            <h1 className="text-lg font-bold">دعوة من <span className="text-primary">{inviter.username}</span></h1>
            <p className="mt-2 text-sm text-muted-foreground">هل تريد قبول الصداقة؟</p>
            <div className="mt-4 flex gap-2">
              <button onClick={accept} className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-bold text-primary-foreground">قبول</button>
              <button onClick={() => navigate({ to: "/social" })} className="rounded-xl border border-border px-4 py-2.5 text-sm">لا شكراً</button>
            </div>
          </>
        )}

        {state === "added" && (
          <>
            <Check className="mx-auto h-8 w-8 text-primary" />
            <h1 className="mt-2 text-lg font-bold">تمت الإضافة!</h1>
            <p className="mt-1 text-sm text-muted-foreground">{inviter?.username} أصبح صديقك</p>
            <button onClick={() => navigate({ to: "/social" })} className="mt-4 w-full rounded-xl bg-primary py-2.5 text-sm font-bold text-primary-foreground">فتح المجتمع</button>
          </>
        )}

        {state === "already" && (
          <>
            <h1 className="text-lg font-bold">أنتم أصدقاء بالفعل</h1>
            <button onClick={() => navigate({ to: "/social" })} className="mt-4 w-full rounded-xl bg-primary py-2.5 text-sm font-bold text-primary-foreground">فتح المجتمع</button>
          </>
        )}

        {state === "self" && (
          <>
            <h1 className="text-lg font-bold">هذا رابط دعوتك أنت</h1>
            <p className="mt-2 text-sm text-muted-foreground">شاركه مع أصدقائك</p>
            <button onClick={() => navigate({ to: "/social" })} className="mt-4 w-full rounded-xl bg-primary py-2.5 text-sm font-bold text-primary-foreground">حسناً</button>
          </>
        )}

        {state === "not-found" && (
          <>
            <X className="mx-auto h-8 w-8 text-destructive" />
            <h1 className="mt-2 text-lg font-bold">رابط غير صالح</h1>
            <button onClick={() => navigate({ to: "/" })} className="mt-4 w-full rounded-xl bg-primary py-2.5 text-sm font-bold text-primary-foreground">الرئيسية</button>
          </>
        )}

        {state === "error" && <p className="text-xs text-destructive">{err}</p>}
      </div>
    </div>
  );
}