import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { apiUrl } from "@/lib/api";
import { getSettings } from "@/lib/storage";
import { badgeOf } from "@/lib/badges";
import {
  Shield, Users, Trophy, Send, Ban, Check, Loader2, ArrowLeft, Plus, Trash2, Activity, Lock, LogOut, Lightbulb, X, Flame, Award,
} from "lucide-react";

// لوحة الإدارة محمية بجلسة Supabase + دور admin في قاعدة البيانات (has_role).
// ممنوع كتابة أي اسم مستخدم أو كلمة مرور هنا: الملف ده بيوصل للمتصفح كـ JS.

export const Route = createFileRoute("/ops-r7q2m9xk4v8t3b6n1z5c")({
  head: () => ({ meta: [{ title: "لوحة الإدارة — صلاتك" }] }),
  component: AdminPage,
});

type AdminGate = "checking" | "signed-out" | "denied" | "ready";

/** فحص دور الأدمن من قاعدة البيانات — لا اعتماد على أي قيمة في الكود أو المتصفح. */
async function isAdminUser(userId: string): Promise<boolean> {
  const { data, error } = await (supabase.rpc as any)("has_role", {
    _user_id: userId,
    _role: "admin",
  });
  return !error && !!data;
}

function AdminPage() {
  const navigate = useNavigate();
  const [gate, setGate] = useState<AdminGate>("checking");
  const [tab, setTab] = useState<"consistency" | "stats" | "users" | "challenges" | "broadcast" | "suggestions">("consistency");

  // نفس ثيم التطبيق
  useEffect(() => {
    try { document.documentElement.classList.toggle("dark", !!getSettings().dark); } catch {}
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      if (!data.session) { setGate("signed-out"); return; }
      const ok = await isAdminUser(data.session.user.id);
      if (cancelled) return;
      setGate(ok ? "ready" : "denied");
    })();
    return () => { cancelled = true; };
  }, []);

  const logout = async () => {
    await supabase.auth.signOut();
    setGate("signed-out");
  };

  if (gate === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (gate !== "ready") {
    return <AdminLogin gate={gate} onUnlock={() => setGate("ready")} onBack={() => navigate({ to: "/" })} />;
  }

  return (
    <div className="min-h-screen bg-background pb-8" dir="rtl">
      <header className="sticky top-0 z-10 border-b border-border bg-card/95 backdrop-blur px-4 py-3">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <button onClick={() => navigate({ to: "/" })} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-accent">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-gold" />
            <h1 className="text-base font-black">لوحة الإدارة</h1>
          </div>
          <button onClick={logout} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-accent" title="خروج">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
        <div className="mx-auto mt-3 flex max-w-2xl gap-1 overflow-x-auto rounded-full bg-muted p-1 text-xs font-bold">
          {([
            ["consistency", "المواظبة", Flame],
            ["stats", "إحصائيات", Activity],
            ["users", "المستخدمون", Users],
            ["challenges", "التحديات", Trophy],
            ["broadcast", "إشعار", Send],
            ["suggestions", "الاقتراحات", Lightbulb],
          ] as const).map(([id, label, Icon]) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex flex-1 items-center justify-center gap-1 rounded-full px-2 py-1.5 ${tab === id ? "bg-card shadow" : "text-muted-foreground"}`}>
              <Icon className="h-3.5 w-3.5" />{label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-2xl p-4">
        {tab === "consistency" && <ConsistencyView />}
        {tab === "stats" && <StatsView />}
        {tab === "users" && <UsersView />}
        {tab === "challenges" && <ChallengesAdmin />}
        {tab === "broadcast" && <BroadcastView />}
        {tab === "suggestions" && <SuggestionsAdmin />}
      </main>
    </div>
  );
}

/* ---- Admin login gate (Supabase auth + admin role) ---- */
function AdminLogin({
  gate,
  onUnlock,
  onBack,
}: {
  gate: "signed-out" | "denied";
  onUnlock: () => void;
  onBack: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error || !data.user) {
        setErr("بيانات الدخول غير صحيحة");
        return;
      }
      const ok = await isAdminUser(data.user.id);
      if (!ok) {
        await supabase.auth.signOut();
        setErr("هذا الحساب لا يملك صلاحية الإدارة");
        return;
      }
      onUnlock();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4" dir="rtl">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl border border-border bg-card p-6 shadow-2xl">
        <button type="button" onClick={onBack} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-accent">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gold/15 text-gold">
          <Lock className="h-8 w-8" />
        </div>
        <div className="text-center">
          <h1 className="text-lg font-black">دخول المسؤول</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {gate === "denied"
              ? "الحساب المسجّل حالياً لا يملك صلاحية الإدارة"
              : "سجّل الدخول بحساب المسؤول (نفس حساب التطبيق)"}
          </p>
        </div>
        <div className="space-y-2">
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            required
            autoComplete="email"
            placeholder="البريد الإلكتروني"
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-primary"
          />
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            required
            autoComplete="current-password"
            placeholder="كلمة المرور"
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-primary"
          />
        </div>
        {err && <p className="text-center text-xs font-bold text-destructive">{err}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-primary py-2.5 text-sm font-bold text-primary-foreground shadow disabled:opacity-60"
        >
          {busy ? "جارٍ التحقق…" : "دخول"}
        </button>
      </form>
    </div>
  );
}

/* ---- المواظبة: الأرقام من سجلّ كل عضو نفسه ---- */
function ConsistencyView() {
  const [days, setDays] = useState(30);
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: profs }, { data: logs }] = await Promise.all([
      supabase.from("profiles").select("id, username, display_name, badge_id").limit(500),
      (supabase as any).from("prayer_logs").select("user_id, log"),
    ]);
    const byUser = new Map<string, any>();
    ((logs as any[]) || []).forEach((r) => byUser.set(r.user_id, r.log || {}));
    const keys: string[] = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
    }
    const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
    const list = ((profs as any[]) || []).map((p) => {
      const log = byUser.get(p.id) || {};
      let count = 0;
      keys.forEach((k) => PRAYERS.forEach((pr) => { if (log[k]?.[pr]) count++; }));
      const possible = keys.length * 5;
      return { ...p, name: p.display_name || p.username, count, pct: possible ? Math.round((count / possible) * 100) : 0 };
    }).sort((a, b) => b.count - a.count);
    setRows(list);
    setLoading(false);
  }, [days]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-3">
      <div className="flex gap-1 rounded-full bg-muted p-1 text-xs font-bold">
        {[7, 30, 90].map((n) => (
          <button key={n} onClick={() => setDays(n)}
            className={`flex-1 rounded-full px-3 py-1.5 ${days === n ? "bg-card text-primary shadow" : "text-muted-foreground"}`}>
            {n} يوم
          </button>
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground">من سجلّ كل عضو نفسه، آخر {days} يوم — {rows.length} عضو</p>
      {loading ? <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /> : (
        <ul className="space-y-2">
          {rows.map((u, i) => (
            <li key={u.id} className={`rounded-2xl border p-3 ${i === 0 ? "border-gold/50 bg-gold/5" : "border-border bg-card"}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-black ${i === 0 ? "bg-gold/25 text-gold" : "bg-muted text-muted-foreground"}`}>{i + 1}</span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-foreground">{u.name}</div>
                    <div className="text-[10px] text-muted-foreground">{u.count} صلاة · {u.pct}%</div>
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  {String(u.badge_id || "").split(",").filter(Boolean).map((id: string) => {
                    const b = badgeOf(id);
                    return b ? (
                      <span key={id} className="rounded-full px-1.5 py-0.5 text-[9px] font-bold"
                        style={{ background: `${b.tint}22`, color: b.tint }}>{b.ar}</span>
                    ) : null;
                  })}
                </div>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full" style={{ width: `${u.pct}%`, background: i === 0 ? "var(--leaf-gold)" : "var(--primary)" }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---- Stats ---- */
function StatsView() {
  const [stats, setStats] = useState<{ users: number; challenges: number; threads: number; subs: number } | null>(null);

  useEffect(() => {
    (async () => {
      const [u, c, t, s] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("challenges").select("id", { count: "exact", head: true }),
        supabase.from("chat_threads").select("id", { count: "exact", head: true }),
        supabase.from("push_subscriptions" as any).select("id", { count: "exact", head: true }),
      ]);
      setStats({
        users: u.count ?? 0, challenges: c.count ?? 0,
        threads: t.count ?? 0, subs: (s as any).count ?? 0,
      });
    })();
  }, []);

  if (!stats) return <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />;

  return (
    <div className="grid grid-cols-2 gap-3">
      <StatCard label="المستخدمون" value={stats.users} />
      <StatCard label="التحديات" value={stats.challenges} />
      <StatCard label="محادثات المساعد" value={stats.threads} />
      <StatCard label="مشتركو الإشعارات" value={stats.subs} />
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 text-center">
      <div className="text-3xl font-black text-primary">{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

/* ---- Users ---- */
function UsersView() {
  const [users, setUsers] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from("profiles")
      .select("id, username, is_banned, streak_days, weekly_prayers, challenge_points, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    setUsers((data as any) || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleBan = async (u: any) => {
    await supabase.from("profiles").update({ is_banned: !u.is_banned }).eq("id", u.id);
    load();
  };

  const deleteUser = async (u: any) => {
    if (!confirm(`حذف المستخدم «${u.username}» نهائياً؟ لا يمكن التراجع.`)) return;
    const { data: sess } = await supabase.auth.getSession();
    const res = await fetch(apiUrl("/api/public/admin/delete-user"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sess.session?.access_token ?? ""}`,
      },
      body: JSON.stringify({ userId: u.id }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { alert("فشل الحذف: " + (j.error || res.status)); return; }
    load();
  };

  const filtered = users.filter((u) => u.username.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-3">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث باسم المستخدم..."
        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
      <div className="text-xs text-muted-foreground">إجمالي: {users.length}</div>
      {loading ? <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /> : (
        <ul className="space-y-2">
          {filtered.map((u) => (
            <li key={u.id} className={`flex items-center justify-between rounded-xl border p-3 ${u.is_banned ? "border-destructive/40 bg-destructive/5" : "border-border bg-card"}`}>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-foreground">{u.username}</span>
                  {u.is_banned && <span className="rounded-full bg-destructive/20 px-2 py-0.5 text-[9px] font-bold text-destructive">محظور</span>}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  🔥 {u.streak_days} • 🕌 {u.weekly_prayers} • ⭐ {u.challenge_points} • {new Date(u.created_at).toLocaleDateString("ar")}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button onClick={() => toggleBan(u)}
                  className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[10px] font-bold ${
                    u.is_banned ? "bg-primary text-primary-foreground" : "bg-destructive/10 text-destructive hover:bg-destructive/20"
                  }`}>
                  {u.is_banned ? <><Check className="h-3 w-3" />فك</> : <><Ban className="h-3 w-3" />حظر</>}
                </button>
                <button onClick={() => deleteUser(u)}
                  title="حذف نهائي"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-destructive text-destructive-foreground hover:opacity-90">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---- Challenges admin ---- */
function ChallengesAdmin() {
  const [list, setList] = useState<any[]>([]);
  const [f, setF] = useState({ title: "", description: "", target: 7, points: 50, days: 7, metric: "weekly_prayers", prize: "" });
  const [busy, setBusy] = useState(false);

  const load = () => supabase.from("challenges").select("*").order("created_at", { ascending: false })
    .then(({ data }) => setList((data as any) || []));

  useEffect(() => { load(); }, []);

  const create = async () => {
    if (!f.title.trim()) return;
    setBusy(true);
    const now = new Date();
    const end = new Date(now.getTime() + f.days * 86400000);
    await (supabase as any).from("challenges").insert({
      title: f.title, description: f.description, target: f.target, points: f.points,
      metric: f.metric, prize: f.prize.trim() || null,
      starts_at: now.toISOString(), ends_at: end.toISOString(),
    });
    setF({ title: "", description: "", target: 7, points: 50, days: 7, metric: "weekly_prayers", prize: "" });
    setBusy(false); load();
  };

  const del = async (id: string) => {
    if (!confirm("حذف التحدي؟")) return;
    await supabase.from("challenges").delete().eq("id", id); load();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4">
        <h3 className="mb-3 text-sm font-black">تحدٍ جديد</h3>
        <div className="space-y-2">
          <input value={f.title} onChange={(e) => setF({...f, title: e.target.value})} placeholder="العنوان"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
          <textarea value={f.description} onChange={(e) => setF({...f, description: e.target.value})} placeholder="الوصف" rows={2}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
          <label className="block text-[10px]">التحدي بيتقاس بإيه
            <select value={f.metric} onChange={(e) => setF({ ...f, metric: e.target.value })}
              className="mt-0.5 w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm">
              <option value="weekly_prayers">صلوات الأسبوع</option>
              <option value="streak_days">أيام المواظبة</option>
              <option value="azkar_count">عدد الأذكار</option>
            </select>
          </label>
          <input value={f.prize} onChange={(e) => setF({ ...f, prize: e.target.value })}
            placeholder="الجائزة (اختياري)"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
          <div className="grid grid-cols-3 gap-2">
            <label className="text-[10px]">الهدف
              <input type="number" min={1} value={f.target} onChange={(e) => setF({...f, target: +e.target.value})}
                className="mt-0.5 w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm" />
            </label>
            <label className="text-[10px]">النقاط
              <input type="number" min={1} value={f.points} onChange={(e) => setF({...f, points: +e.target.value})}
                className="mt-0.5 w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm" />
            </label>
            <label className="text-[10px]">المدة (أيام)
              <input type="number" min={1} value={f.days} onChange={(e) => setF({...f, days: +e.target.value})}
                className="mt-0.5 w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm" />
            </label>
          </div>
          <button onClick={create} disabled={busy || !f.title}
            className="flex w-full items-center justify-center gap-1 rounded-full bg-primary py-2 text-xs font-bold text-primary-foreground disabled:opacity-50">
            <Plus className="h-3 w-3" /> إنشاء
          </button>
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-black text-muted-foreground">التحديات ({list.length})</h3>
        <ul className="space-y-2">
          {list.map((c) => {
            const active = new Date(c.ends_at) > new Date();
            return (
              <li key={c.id} className="flex items-start justify-between rounded-xl border border-border bg-card p-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold">{c.title}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${active ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>
                      {active ? "نشط" : "منتهي"}
                    </span>
                  </div>
                  <p className="text-[10px] text-muted-foreground">{c.description}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    {c.metric === "streak_days" ? "مواظبة" : c.metric === "azkar_count" ? "أذكار" : "صلوات الأسبوع"} حتى {c.target} • {c.points} نقطة • ينتهي: {new Date(c.ends_at).toLocaleDateString("ar")}
                  </p>
                  {c.prize && (
                    <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-bold text-gold">
                      <Award className="h-3 w-3" /> الجائزة: {c.prize}
                    </p>
                  )}
                </div>
                <button onClick={() => del(c.id)} className="text-destructive"><Trash2 className="h-4 w-4" /></button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/* ---- Broadcast ---- */
function BroadcastView() {
  const [title, setTitle] = useState("رسالة من صلاتك");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const send = async () => {
    if (!body.trim()) return;
    setBusy(true); setMsg("");
    try {
      const { data: sess } = await supabase.auth.getSession();
      const res = await fetch(apiUrl("/api/public/broadcast"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sess.session?.access_token}` },
        body: JSON.stringify({ title, body }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "فشل الإرسال");
      setMsg(`تم الإرسال إلى ${j.sent} مشترك`);
      setBody("");
    } catch (e: any) {
      setMsg("خطأ: " + (e?.message || ""));
    } finally { setBusy(false); }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
      <p className="text-xs text-muted-foreground">أرسل إشعاراً فورياً لجميع المشتركين في إشعارات التطبيق.</p>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="العنوان"
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
      <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="نص الرسالة" rows={4}
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
      <button onClick={send} disabled={busy || !body}
        className="flex w-full items-center justify-center gap-1 rounded-full bg-primary py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} إرسال للجميع
      </button>
      {msg && <p className="text-center text-xs text-muted-foreground">{msg}</p>}
    </div>
  );
}

/* ---- Suggestions (user proposals: approve / decline) ---- */
function SuggestionsAdmin() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const res = await fetch(apiUrl("/api/public/admin/suggestions"), {
        headers: { Authorization: `Bearer ${sess.session?.access_token ?? ""}` },
      });
      const j = await res.json().catch(() => ({ items: [] }));
      setItems(j.items || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const setStatus = async (id: string, status: "approved" | "declined" | "pending") => {
    const { data: sess } = await supabase.auth.getSession();
    await fetch(apiUrl("/api/public/admin/suggestions"), {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sess.session?.access_token ?? ""}`,
      },
      body: JSON.stringify({ id, status }),
    });
    load();
  };

  const del = async (id: string) => {
    if (!confirm("حذف الاقتراح نهائياً؟")) return;
    const { data: sess } = await supabase.auth.getSession();
    await fetch(apiUrl("/api/public/admin/suggestions"), {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sess.session?.access_token ?? ""}`,
      },
      body: JSON.stringify({ id }),
    });
    load();
  };

  const visible = showAll ? items : items.filter((s) => s.status === "pending");
  const badge = (status: string) =>
    status === "approved" ? "bg-primary/20 text-primary"
    : status === "declined" ? "bg-destructive/20 text-destructive"
    : "bg-gold/20 text-gold";
  const statusLabel = (status: string) =>
    status === "approved" ? "معتمد" : status === "declined" ? "مرفوض" : "قيد المراجعة";

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-xs text-muted-foreground">
          الإجمالي: {items.length} • قيد المراجعة: {items.filter((s) => s.status === "pending").length}
        </div>
        <button onClick={() => setShowAll((v) => !v)}
          className="rounded-full border border-border bg-background px-3 py-1.5 text-[10px] font-bold text-muted-foreground hover:bg-accent">
          {showAll ? "القيد المراجعة فقط" : "عرض الكل"}
        </button>
      </div>
      {loading ? <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /> : visible.length === 0 ? (
        <p className="py-8 text-center text-xs text-muted-foreground">لا توجد اقتراحات هنا.</p>
      ) : (
        <ul className="space-y-2">
          {visible.map((s) => (
            <li key={s.id} className="rounded-xl border border-border bg-card p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-foreground">{s.title}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${badge(s.status)}`}>{statusLabel(s.status)}</span>
                  </div>
                  <p className="mt-1 text-xs leading-6 text-muted-foreground">{s.body}</p>
                  <div className="mt-1 flex items-center gap-2 text-[10px] text-muted-foreground">
                    <span className="font-bold text-foreground/70">👤 {s.username || "زائر"}</span>
                    <span>• {new Date(s.created_at).toLocaleDateString("ar")}</span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {s.status !== "approved" && (
                    <button onClick={() => setStatus(s.id, "approved")} title="اعتماد"
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground hover:opacity-90">
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {s.status !== "declined" && (
                    <button onClick={() => setStatus(s.id, "declined")} title="رفض"
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-destructive/10 text-destructive hover:bg-destructive/20">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button onClick={() => del(s.id)} title="حذف"
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-destructive text-destructive-foreground hover:opacity-90">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
