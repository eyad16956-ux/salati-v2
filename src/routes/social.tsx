import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { badgeOf, badgesOf } from "@/lib/badges";
import { AVATARS, Avatar, shownName, type Person } from "@/lib/social-ui";
import { getSettings } from "@/lib/storage";
import {
  weekStartKey, previousWeekStartKey, isFirstDayOfWeek, fetchWeekly,
  isAtRiskToday, type WeeklyRow,
} from "@/lib/community";
import {
  Users, Trophy, Target, Share2, Copy, Check, Loader2, ArrowLeft,
  Flame, Sparkles, BookOpen, UserPlus, Award, Globe2, Lock, Plus, LogOut, Trash2,
} from "lucide-react";

export const Route = createFileRoute("/social")({
  head: () => ({
    meta: [
      { title: "المجتمع — صلاتك" },
      { name: "description", content: "المتصدرون، الأصدقاء، والتحديات الأسبوعية داخل تطبيق صلاتك" },
    ],
  }),
  component: SocialPage,
});

type Profile = {
  id: string; username: string; invite_code: string | null;
  display_name?: string | null; avatar_id?: string | null; badge_id?: string | null;
  show_in_community?: boolean | null;
  streak_days: number; weekly_prayers: number; challenge_points: number; azkar_count: number;
  prayers_today?: number | null; last_prayer_date?: string | null;
};

type Khatma = {
  id: string; title: string; total_juz: number; join_code: string;
  created_by: string; created_at: string; completed_at: string | null;
};
type KhatmaClaim = {
  khatma_id: string; juz: number; user_id: string;
  status: "claimed" | "done"; done_at?: string | null;
};

type Challenge = {
  id: string; title: string; description: string; target: number; points: number;
  starts_at: string; ends_at: string; metric?: string; prize?: string | null;
};
type Progress = { challenge_id: string; progress: number; completed_at: string | null };

type SubTab = "leaderboard" | "friends" | "khatma" | "challenges" | "share";
type Metric = "streak_days" | "weekly_prayers" | "challenge_points" | "azkar_count";

const METRIC_LABEL: Record<Metric, string> = {
  streak_days: "المواظبة (أيام)",
  weekly_prayers: "صلوات الأسبوع",
  challenge_points: "نقاط التحديات",
  azkar_count: "الأذكار",
};

function SocialPage() {
  const navigate = useNavigate();
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<SubTab>("leaderboard");

  // نفس ثيم التطبيق: من غير السطر ده الشاشة كانت بتفضل فاتحة في الوضع الليلي
  useEffect(() => {
    try { document.documentElement.classList.toggle("dark", !!getSettings().dark); } catch {}
  }, []);
  const [me, setMe] = useState<Profile | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // ملفه الشخصي: الاسم الظاهر والصورة. أول مرة بيسأله، وبعد كده بيفتح على طول.
  const uid = session?.user?.id;
  useEffect(() => {
    if (!uid) { setMe(null); return; }
    let cancel = false;
    supabase.from("profiles")
      .select("id, username, invite_code, display_name, avatar_id, badge_id, show_in_community, streak_days, weekly_prayers, challenge_points, azkar_count")
      .eq("id", uid).maybeSingle()
      .then(({ data }) => {
        if (cancel) return;
        setMe((data as any) || null);
        if (data && !(data as any).display_name) setSetupOpen(true);
      });
    return () => { cancel = true; };
  }, [uid]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4" dir="rtl">
        <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-6 text-center shadow-xl">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
            <Users className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-xl font-bold text-foreground">المجتمع</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            سجّل الدخول للانضمام إلى المتصدرين، إضافة أصدقاء، والمشاركة في التحديات الأسبوعية.
          </p>
          <button
            onClick={() => navigate({ to: "/auth" })}
            className="mt-4 w-full rounded-xl bg-primary py-2.5 text-sm font-bold text-primary-foreground"
          >تسجيل الدخول</button>
          <button
            onClick={() => navigate({ to: "/" })}
            className="mt-2 w-full text-xs text-muted-foreground"
          >← العودة</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24" dir="rtl">
      <header className="sticky top-0 z-10 border-b border-border bg-card/95 backdrop-blur px-4 py-3">
        <div className="mx-auto flex max-w-md items-center justify-between">
          <button onClick={() => navigate({ to: "/" })} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-accent">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="text-base font-black text-foreground">المجتمع</h1>
          <div className="w-9" />
        </div>
        <div className="mx-auto mt-3 flex max-w-md gap-1 overflow-x-auto rounded-full bg-muted p-1 text-xs font-bold">
          {([
            ["leaderboard", "المتصدرون", Trophy],
            ["friends", "الأصدقاء", Users],
            ["khatma", "الختمة", BookOpen],
            ["challenges", "التحديات", Target],
            ["share", "شارك", Share2],
          ] as const).map(([id, label, Icon]) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex flex-1 items-center justify-center gap-1 rounded-full px-2 py-1.5 transition ${
                tab === id ? "bg-card shadow" : "text-muted-foreground"
              }`}>
              <Icon className="h-3.5 w-3.5" /><span>{label}</span>
            </button>
          ))}
        </div>
      </header>

       <main className="mx-auto max-w-md p-4">
        {tab === "leaderboard" && <LeaderboardTab userId={session.user.id} />}
        {tab === "friends" && <FriendsView userId={session.user.id} />}
        {tab === "khatma" && <KhatmaView userId={session.user.id} />}
        {tab === "challenges" && <ChallengesView userId={session.user.id} />}
        {tab === "share" && <ShareView userId={session.user.id} />}
      </main>

      {setupOpen && uid && (
        <ProfileSetup
          userId={uid}
          me={me}
          onSaved={(patch) => { setMe((prev) => ({ ...(prev as Profile), ...patch })); setSetupOpen(false); }}
          onSkip={() => setSetupOpen(false)}
        />
      )}
    </div>
  );
}

/* ============ إعداد الملف الشخصي ============ */
function ProfileSetup({
  userId, me, onSaved, onSkip,
}: {
  userId: string; me: Profile | null;
  onSaved: (patch: { display_name: string; avatar_id: string }) => void;
  onSkip: () => void;
}) {
  const [name, setName] = useState(me?.display_name ?? "");
  const [avatar, setAvatar] = useState(me?.avatar_id ?? "emerald");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // المعاينة تبدأ فاضية — مفيش أي اسم حقيقي بيتحط لوحده
  const typed = name.trim();
  const preview: Person = { username: null, display_name: typed, avatar_id: avatar };

  const save = async () => {
    const v = name.trim();
    if (v.length < 2) { setErr("الاسم قصير جداً — حرفين على الأقل"); return; }
    if (v.length > 20) { setErr("الاسم طويل — ٢٠ حرف كحد أقصى"); return; }
    setBusy(true); setErr(null);
    const { error } = await (supabase as any).from("profiles")
      .update({ display_name: v, avatar_id: avatar }).eq("id", userId);
    setBusy(false);
    if (error) { setErr("تعذّر الحفظ، جرّب تاني"); return; }
    onSaved({ display_name: v, avatar_id: avatar });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 backdrop-blur-sm sm:items-center" dir="rtl">
      <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-5 shadow-2xl">
        <div className="mb-1 text-base font-black text-foreground">اسمك في المجتمع</div>
        <p className="mb-4 text-[11px] leading-relaxed text-muted-foreground">
          ده اللي هيظهر لأصدقائك على المتصدرين. مش لازم اسمك الحقيقي — اختار أي اسم تحبه.
        </p>

        <div className="mb-4 flex items-center gap-3 rounded-2xl border border-border bg-background p-3">
          <Avatar person={preview} size={44} />
          <div className="min-w-0">
            {typed ? (
              <div className="truncate text-sm font-black text-foreground">{typed}</div>
            ) : (
              <div className="truncate text-sm font-bold text-muted-foreground">اسمك هنا</div>
            )}
            <div className="text-[10px] text-muted-foreground">معاينة</div>
          </div>
        </div>

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={20}
          placeholder="اكتب اسمك هنا"
          className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
        />

        <div className="mt-3 flex justify-between gap-2">
          {AVATARS.map((a) => (
            <button key={a.id} onClick={() => setAvatar(a.id)} aria-label={a.id}
              className="flex h-10 w-10 items-center justify-center rounded-full transition-transform"
              style={{
                background: a.bg, color: a.fg,
                boxShadow: avatar === a.id ? `0 0 0 2.5px var(--primary), inset 0 0 0 1.5px ${a.ring}` : `inset 0 0 0 1.5px ${a.ring}`,
                transform: avatar === a.id ? "scale(1.06)" : undefined,
              }}
            >
              <span className="text-sm font-black">{(name.trim()[0] || "؟").toUpperCase()}</span>
            </button>
          ))}
        </div>

        {err && <p className="mt-2 text-[11px] font-bold text-destructive">{err}</p>}

        <button onClick={save} disabled={busy}
          className="mt-4 w-full rounded-full bg-primary py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-60">
          {busy ? "..." : "احفظ اسمي"}
        </button>
        <button onClick={onSkip} className="mt-2 w-full py-1 text-[11px] text-muted-foreground">لاحقاً</button>
      </div>
    </div>
  );
}

/* ============ Leaderboard Tab (public / private communities) ============ */
type Community = { id: string; name: string; description: string; join_code: string; created_by: string; created_at: string };

function LeaderboardTab({ userId }: { userId: string }) {
  const [scope, setScope] = useState<"public" | "private">("public");
  const [communities, setCommunities] = useState<Community[]>([]);
  const [memberMap, setMemberMap] = useState<Record<string, number>>({}); // community_id -> member count
  const [activeCommunity, setActiveCommunity] = useState<Community | null>(null);
  const [memberIds, setMemberIds] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);

  const loadMyCommunities = useCallback(async () => {
    setLoading(true);
    const { data: myMemberships } = await (supabase.from("community_members" as any)
      .select("community_id")
      .eq("user_id", userId));
    const ids = (myMemberships as any[] | null || []).map((m) => m.community_id);
    if (ids.length === 0) { setCommunities([]); setMemberMap({}); setLoading(false); return; }
    const [{ data: comms }, { data: allMembers }] = await Promise.all([
      (supabase.from("communities" as any).select("*").in("id", ids).order("created_at", { ascending: false })),
      (supabase.from("community_members" as any).select("community_id").in("community_id", ids)),
    ]);
    const counts: Record<string, number> = {};
    ((allMembers as any[]) || []).forEach((m: any) => { counts[m.community_id] = (counts[m.community_id] ?? 0) + 1; });
    setCommunities((comms as any[]) || []);
    setMemberMap(counts);
    setLoading(false);
  }, [userId]);

  useEffect(() => { loadMyCommunities(); }, [loadMyCommunities]);

  const openCommunity = async (c: Community) => {
    const { data } = await (supabase.from("community_members" as any).select("user_id").eq("community_id", c.id));
    setMemberIds(((data as any[]) || []).map((m) => m.user_id));
    setActiveCommunity(c);
  };

  return (
    <div className="space-y-3">
      {/* Scope switcher */}
      <div className="flex gap-1 rounded-full bg-muted p-1 text-xs font-bold">
        <button onClick={() => { setScope("public"); setActiveCommunity(null); setMemberIds(null); }}
          className={`flex flex-1 items-center justify-center gap-1 rounded-full px-3 py-1.5 ${scope === "public" ? "bg-card shadow" : "text-muted-foreground"}`}>
          <Globe2 className="h-3.5 w-3.5" /> عام
        </button>
        <button onClick={() => { setScope("private"); setActiveCommunity(null); setMemberIds(null); }}
          className={`flex flex-1 items-center justify-center gap-1 rounded-full px-3 py-1.5 ${scope === "private" ? "bg-card shadow" : "text-muted-foreground"}`}>
          <Lock className="h-3.5 w-3.5" /> خاص
        </button>
      </div>

      {scope === "public" && <LeaderboardView userId={userId} />}

      {scope === "private" && !activeCommunity && (
        <PrivateCommunitiesList
          userId={userId}
          communities={communities}
          memberMap={memberMap}
          loading={loading}
          onSelect={openCommunity}
          onChange={loadMyCommunities}
        />
      )}

      {scope === "private" && activeCommunity && (
        <div className="space-y-3">
          <button onClick={() => { setActiveCommunity(null); setMemberIds(null); loadMyCommunities(); }}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" /> عودة للمجموعات
          </button>
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-foreground">{activeCommunity.name}</h3>
                {activeCommunity.description && <p className="text-[11px] text-muted-foreground">{activeCommunity.description}</p>}
                <p className="mt-1 text-[10px] text-muted-foreground">كود الانضمام: <span className="font-mono font-black text-primary tracking-widest">{activeCommunity.join_code}</span></p>
              </div>
            </div>
          </div>
          <LeaderboardView userId={userId} memberIds={memberIds ?? []} emptyLabel="لا يوجد أعضاء لعرضهم بعد" />
        </div>
      )}
    </div>
  );
}

function PrivateCommunitiesList({
  userId, communities, memberMap, loading, onSelect, onChange,
}: {
  userId: string; communities: Community[]; memberMap: Record<string, number>;
  loading: boolean; onSelect: (c: Community) => void; onChange: () => void;
}) {
  const [mode, setMode] = useState<"list" | "create" | "join">("list");
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const create = async () => {
    if (!name.trim()) return;
    setBusy(true); setErr("");
    const { error } = await (supabase.from("communities" as any).insert({
      name: name.trim(), description: desc.trim(), created_by: userId,
    }));
    setBusy(false);
    if (error) { setErr(error.message); return; }
    setName(""); setDesc(""); setMode("list"); onChange();
  };

  const join = async () => {
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) { setErr("كود غير صالح"); return; }
    setBusy(true); setErr("");
    const { data: c, error: e1 } = await (supabase.from("communities" as any)
      .select("id, name").eq("join_code", code).maybeSingle());
    if (e1 || !c) { setBusy(false); setErr("لا توجد مجموعة بهذا الكود"); return; }
    const { error: e2 } = await (supabase.from("community_members" as any)
      .insert({ community_id: (c as any).id, user_id: userId }));
    setBusy(false);
    if (e2 && !/duplicate/i.test(e2.message)) { setErr(e2.message); return; }
    setJoinCode(""); setMode("list"); onChange();
  };

  const leave = async (c: Community) => {
    if (!confirm(`الخروج من مجموعة «${c.name}»؟`)) return;
    await (supabase.from("community_members" as any).delete().eq("community_id", c.id).eq("user_id", userId));
    onChange();
  };

  const remove = async (c: Community) => {
    if (!confirm(`حذف المجموعة «${c.name}» نهائياً؟`)) return;
    await (supabase.from("communities" as any).delete().eq("id", c.id));
    onChange();
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => { setMode("create"); setErr(""); }}
          className="flex items-center justify-center gap-1 rounded-xl bg-primary py-2.5 text-xs font-bold text-primary-foreground">
          <Plus className="h-3.5 w-3.5" /> إنشاء مجموعة
        </button>
        <button onClick={() => { setMode("join"); setErr(""); }}
          className="flex items-center justify-center gap-1 rounded-xl border border-primary/40 py-2.5 text-xs font-bold text-primary">
          <UserPlus className="h-3.5 w-3.5" /> انضمام بكود
        </button>
      </div>

      {mode === "create" && (
        <div className="rounded-2xl border border-border bg-card p-3 space-y-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="اسم المجموعة"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
          <textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="وصف (اختياري)" rows={2}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
          {err && <p className="text-[11px] text-destructive">{err}</p>}
          <div className="flex gap-2">
            <button onClick={create} disabled={busy || !name.trim()}
              className="flex-1 rounded-full bg-primary py-2 text-xs font-bold text-primary-foreground disabled:opacity-50">
              {busy ? <Loader2 className="mx-auto h-3.5 w-3.5 animate-spin" /> : "إنشاء"}
            </button>
            <button onClick={() => setMode("list")} className="rounded-full border border-border px-4 py-2 text-xs">إلغاء</button>
          </div>
        </div>
      )}

      {mode === "join" && (
        <div className="rounded-2xl border border-border bg-card p-3 space-y-2">
          <input value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="كود المجموعة (مثال: A1B2C3)"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-center font-mono tracking-widest text-sm" />
          {err && <p className="text-[11px] text-destructive">{err}</p>}
          <div className="flex gap-2">
            <button onClick={join} disabled={busy || joinCode.trim().length < 4}
              className="flex-1 rounded-full bg-primary py-2 text-xs font-bold text-primary-foreground disabled:opacity-50">
              {busy ? <Loader2 className="mx-auto h-3.5 w-3.5 animate-spin" /> : "انضمام"}
            </button>
            <button onClick={() => setMode("list")} className="rounded-full border border-border px-4 py-2 text-xs">إلغاء</button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : communities.length === 0 ? (
        <p className="rounded-xl bg-muted/30 p-6 text-center text-xs text-muted-foreground">
          لم تنضم لأي مجموعة بعد. أنشئ مجموعة جديدة أو انضم بكود.
        </p>
      ) : (
        <ul className="space-y-2">
          {communities.map((c) => {
            const mine = c.created_by === userId;
            return (
              <li key={c.id} className="rounded-2xl border border-border bg-card p-3">
                <div className="flex items-start justify-between gap-2">
                  <button onClick={() => onSelect(c)} className="flex-1 text-right">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-black text-foreground">{c.name}</span>
                      {mine && <span className="rounded-full bg-primary/20 px-2 py-0.5 text-[9px] font-bold text-primary">أنشأتها</span>}
                    </div>
                    {c.description && <p className="text-[11px] text-muted-foreground">{c.description}</p>}
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      كود: <span className="font-mono font-black text-primary">{c.join_code}</span> • أعضاء: {memberMap[c.id] ?? 0}
                    </p>
                  </button>
                  <div className="flex flex-col gap-1">
                    {mine ? (
                      <button onClick={() => remove(c)} title="حذف المجموعة"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-destructive/10 text-destructive hover:bg-destructive/20">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button onClick={() => leave(c)} title="خروج"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                        <LogOut className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ============ Leaderboard ============ */
function LeaderboardView({ userId, memberIds, emptyLabel, respectVisibility = true }: { userId: string; memberIds?: string[]; emptyLabel?: string; respectVisibility?: boolean }) {
  const [metric, setMetric] = useState<Metric>("streak_days");
  const [rows, setRows] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    if (memberIds && memberIds.length === 0) {
      setRows([]); setLoading(false); return;
    }
    let q = supabase.from("profiles")
      .select("id, username, invite_code, display_name, avatar_id, badge_id, show_in_community, streak_days, weekly_prayers, challenge_points, azkar_count")
      .order(metric, { ascending: false })
      .limit(50);
    if (memberIds) q = q.in("id", memberIds);
    q.then(({ data }) => {
      const all = ((data as any) || []) as Profile[];
      // في المجتمع العام: اللي قافل الظهور مبيبانش لحد. في المجتمع الخاص بين أصحابه بيظهر عادي.
      setRows(respectVisibility ? all.filter((r) => r.show_in_community !== false || r.id === userId) : all);
      setLoading(false);
    });
  }, [metric, memberIds ? memberIds.join(",") : "all", respectVisibility]);

  const myRank = rows.findIndex((r) => r.id === userId);

  return (
    <div className="space-y-3">
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {(Object.keys(METRIC_LABEL) as Metric[]).map((m) => (
          <button key={m} onClick={() => setMetric(m)}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
              metric === m ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground"
            }`}>{METRIC_LABEL[m]}</button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">{emptyLabel ?? "لا توجد بيانات بعد"}</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((r, i) => (
            <li key={r.id} className={`flex items-center justify-between rounded-2xl border p-3 ${
              r.id === userId ? "border-primary bg-primary/5" : "border-border bg-card"
            }`}>
              <div className="flex min-w-0 items-center gap-2.5">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                  i === 0 ? "bg-gold/20 text-gold" : i < 3 ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                }`}>{i + 1}</span>
                <Avatar person={r} size={34} />
                <span className="truncate text-sm font-bold text-foreground">{shownName(r)}</span>
                {badgesOf(r.badge_id).map((b) => (
                  <span key={b.id} className="shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold"
                    style={{ background: `${b.tint}22`, color: b.tint }}>{b.ar}</span>
                ))}
                {r.id === userId && <span className="shrink-0 rounded-full bg-primary/20 px-2 py-0.5 text-[9px] font-bold text-primary">أنت</span>}
              </div>
              <span className="flex items-center gap-1 text-sm font-black text-primary">
                {(r as any)[metric] ?? 0}
                {metric === "streak_days" && <Flame className="h-3.5 w-3.5 text-gold" />}
              </span>
            </li>
          ))}
        </ul>
      )}

      {myRank >= 0 && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-2 text-center text-xs text-primary">
          مركزك: <b>{myRank + 1}</b> من {rows.length}
        </div>
      )}
    </div>
  );
}

/* ============ Friends ============ */
function FriendsView({ userId }: { userId: string }) {
  const [me, setMe] = useState<Profile | null>(null);
  const [friends, setFriends] = useState<Profile[]>([]);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<Profile[]>([]);
  const [searching, setSearching] = useState(false);
  const [nudged, setNudged] = useState<Record<string, boolean>>({});
  const [incoming, setIncoming] = useState<{ id: string; from: Person }[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: prof }, { data: fs }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("friendships").select("user_id, friend_id").or(`user_id.eq.${userId},friend_id.eq.${userId}`),
    ]);
    setMe(prof as any);
    const ids = Array.from(new Set((fs || []).map((f: any) => f.user_id === userId ? f.friend_id : f.user_id)));
    if (ids.length) {
      const { data: fp } = await supabase.from("profiles")
        .select("id, username, invite_code, display_name, avatar_id, badge_id, show_in_community, streak_days, weekly_prayers, challenge_points, azkar_count, prayers_today, last_prayer_date")
        .in("id", ids)
        .order("streak_days", { ascending: false });
      setFriends((fp as any) || []);
    } else setFriends([]);

    // تشجيع وصلك ومشوفتوش لسه
    const { data: ns } = await (supabase as any).from("friend_nudges")
      .select("id, from_user")
      .eq("to_user", userId).is("seen_at", null)
      .order("created_at", { ascending: false }).limit(10);
    if (ns && ns.length) {
      const fromIds = Array.from(new Set((ns as any[]).map((n) => n.from_user)));
      const { data: np } = await supabase.from("profiles")
        .select("id, username, display_name, avatar_id").in("id", fromIds);
      const byId = new Map<string, any>(((np as any[]) || []).map((p: any) => [p.id, p]));
      setIncoming((ns as any[]).map((n) => ({ id: n.id, from: (byId.get(n.from_user) as Person) || { username: "صديق" } })));
    } else setIncoming([]);

    setLoading(false);
  }, [userId]);

  const nudge = async (fid: string) => {
    const { error } = await (supabase as any).from("friend_nudges").insert({ from_user: userId, to_user: fid });
    if (error) return;
    setNudged((m) => ({ ...m, [fid]: true }));
    setTimeout(() => setNudged((m) => ({ ...m, [fid]: false })), 2500);
  };

  const clearIncoming = async () => {
    if (!incoming.length) return;
    await (supabase as any).from("friend_nudges")
      .update({ seen_at: new Date().toISOString() })
      .in("id", incoming.map((n) => n.id));
    setIncoming([]);
  };

  useEffect(() => { load(); }, [load]);

  // لازم يتحسب على مسار النشر (‎/salati-v2/‎) وإلا الرابط يدّي 404 على GitHub Pages
  const inviteUrl = me?.invite_code && typeof window !== "undefined"
    ? new URL(`${import.meta.env.BASE_URL}invite/${me.invite_code}`, window.location.origin).href
    : "";
  const qrUrl = inviteUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=8&data=${encodeURIComponent(inviteUrl)}`
    : "";

  const copy = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true); setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const copyCode = async () => {
    if (!me?.invite_code) return;
    try {
      await navigator.clipboard.writeText(me.invite_code);
      setCopiedCode(true); setTimeout(() => setCopiedCode(false), 2000);
    } catch {}
  };

  const share = async () => {
    if (!inviteUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "انضم لي في صلاتك",
          text: `صديقك ${me?.username ?? ""} يدعوك للانضمام في تطبيق «صلاتك» — لنحافظ على صلاتنا معاً 🤍`,
          url: inviteUrl,
        });
      } catch {}
    } else copy();
  };

  const runSearch = async () => {
    const q = search.trim();
    if (q.length < 2) { setResults([]); return; }
    setSearching(true);
    const { data } = await supabase.from("profiles")
      .select("id, username, invite_code, display_name, avatar_id, badge_id, show_in_community, streak_days, weekly_prayers, challenge_points, azkar_count")
      .ilike("username", `%${q}%`)
      .neq("id", userId)
      .limit(10);
    setResults(((data as any) || []).filter((r: Profile) => r.show_in_community !== false));
    setSearching(false);
  };

  const addFriend = async (fid: string) => {
    const { error } = await supabase.from("friendships").insert({ user_id: userId, friend_id: fid });
    if (error && !/duplicate/i.test(error.message)) { alert("تعذّر إضافة الصديق"); return; }
    setResults([]); setSearch("");
    load();
  };

  const removeFriend = async (fid: string) => {
    if (!confirm("حذف الصديق؟")) return;
    await supabase.from("friendships").delete().or(`and(user_id.eq.${userId},friend_id.eq.${fid}),and(user_id.eq.${fid},friend_id.eq.${userId})`);
    load();
  };

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  // سلسلته شغّالة ومصلّاش النهاردة واليوم قرب يخلص
  const atRisk = friends.filter((f) => isAtRiskToday(f));

  return (
    <div className="space-y-4">
      {incoming.length > 0 && (
        <div className="rounded-2xl border border-gold/40 bg-gold/10 p-3">
          <div className="flex items-start gap-2">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <div className="flex-1">
              <div className="text-xs font-black text-foreground">وصلك تشجيع</div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {incoming.map((n) => (
                  <span key={n.id} className="flex items-center gap-1 rounded-full bg-card px-2 py-1 text-[10px] font-bold text-foreground">
                    <Avatar person={n.from} size={18} /> {shownName(n.from)}
                  </span>
                ))}
              </div>
            </div>
            <button onClick={clearIncoming} className="shrink-0 text-[10px] font-bold text-muted-foreground">تم</button>
          </div>
        </div>
      )}

      {atRisk.length > 0 && (
        <div className="rounded-2xl border border-gold/45 bg-gold/10 p-3">
          <div className="flex items-start gap-2">
            <Flame className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <div className="flex-1">
              <div className="text-xs font-black text-foreground">على وشك يكسر سلسلته</div>
              <p className="mt-0.5 text-[10px] leading-relaxed text-muted-foreground">
                اليوم قرب يخلص ومصلّاش لسه — كلمة منك بتفرق.
              </p>
              <ul className="mt-2 space-y-1.5">
                {atRisk.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-2 rounded-xl bg-card px-2.5 py-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <Avatar person={f} size={26} />
                      <span className="truncate text-xs font-bold text-foreground">{shownName(f)}</span>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        <Flame className="inline h-3 w-3 text-gold" /> {f.streak_days}
                      </span>
                    </div>
                    <button onClick={() => nudge(f.id)}
                      className={`flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                        nudged[f.id] ? "bg-primary/15 text-primary" : "bg-gold/20 text-gold"
                      }`}>
                      <Sparkles className="h-3 w-3" />{nudged[f.id] ? "أُرسل" : "شجّعه"}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4">
        <div className="mb-2 flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-black text-foreground">ادعُ صديقاً</h3>
        </div>

        {/* Invite code chip */}
        <div className="mb-3 rounded-xl bg-card border border-border p-3">
          <p className="text-[10px] text-muted-foreground mb-1">كود الدعوة الخاص بك</p>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-2xl font-black tracking-widest text-primary select-all">
              {me?.invite_code ?? "—"}
            </span>
            <button onClick={copyCode} className="flex items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1.5 text-[11px] font-bold text-primary">
              {copiedCode ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedCode ? "تم" : "نسخ"}
            </button>
          </div>
        </div>

        <p className="text-[11px] text-muted-foreground mb-2">
          شارك الرابط أو الكود مع صديقك، أو اعرض كود QR لمسحه بكاميرا الهاتف.
        </p>
        <div className="flex gap-1.5">
          <input readOnly value={inviteUrl} onClick={(e) => (e.target as HTMLInputElement).select()}
            className="flex-1 rounded-lg border border-border bg-background px-2 py-1.5 text-[11px]" />
          <button onClick={copy} className="flex items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1.5 text-xs font-bold text-primary">
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          </button>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button onClick={share} className="flex items-center justify-center gap-1 rounded-lg bg-primary py-2 text-xs font-bold text-primary-foreground">
            <Share2 className="h-3.5 w-3.5" /> مشاركة
          </button>
          <button onClick={() => setShowQR((v) => !v)}
            className="rounded-lg border border-primary/40 py-2 text-xs font-bold text-primary">
            {showQR ? "إخفاء QR" : "عرض QR"}
          </button>
        </div>
        {showQR && qrUrl && (
          <div className="mt-3 flex flex-col items-center rounded-xl bg-white p-3">
            <img src={qrUrl} alt="QR" width={220} height={220} className="rounded-lg" />
            <p className="mt-2 text-[10px] text-gray-500">امسح الكود بكاميرا الهاتف</p>
          </div>
        )}
      </div>

      {/* ترتيبك مع أصدقائك — المجتمع الخاص، الظهور فيه مش اختياري */}
      <FriendsBoard userId={userId} friends={friends} me={me} />

      {/* Search & add by username */}
      <div className="rounded-2xl border border-border bg-card p-4">
        <h3 className="mb-2 flex items-center gap-1 text-sm font-black text-foreground">
          <UserPlus className="h-4 w-4 text-primary" /> إضافة بالاسم
        </h3>
        <div className="flex gap-1.5">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") runSearch(); }}
            placeholder="ابحث باسم المستخدم..."
            className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs outline-none focus:border-primary"
          />
          <button onClick={runSearch} disabled={searching || search.trim().length < 2}
            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground disabled:opacity-50">
            {searching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "بحث"}
          </button>
        </div>
        {results.length > 0 && (
          <ul className="mt-2 space-y-1.5">
            {results.map((r) => (
              <li key={r.id} className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
                <div className="flex items-center gap-2">
                  <Avatar person={r} size={30} />
                  <div>
                    <div className="text-sm font-bold">{shownName(r)}</div>
                    <div className="text-[10px] text-muted-foreground">
                      <Flame className="inline h-3 w-3 text-gold" /> {r.streak_days} • 🕌 {r.weekly_prayers}
                    </div>
                  </div>
                </div>
                <button onClick={() => addFriend(r.id)}
                  className="rounded-full bg-primary px-3 py-1 text-[10px] font-bold text-primary-foreground">إضافة</button>
              </li>
            ))}
          </ul>
        )}
        {!searching && search.trim().length >= 2 && results.length === 0 && (
          <p className="mt-2 text-center text-[10px] text-muted-foreground">لا نتائج</p>
        )}
      </div>

      <div>
        <h3 className="mb-2 text-xs font-black text-muted-foreground">أصدقائي ({friends.length})</h3>
        {friends.length === 0 ? (
          <p className="rounded-xl bg-muted/30 p-4 text-center text-xs text-muted-foreground">لا يوجد أصدقاء بعد. شارك رابط الدعوة!</p>
        ) : (
          <ul className="space-y-2">
            {friends.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card p-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar person={f} size={38} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-foreground">{shownName(f)}</span>
                      {badgesOf(f.badge_id).map((b) => (
                        <span key={b.id} className="shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold"
                          style={{ background: `${b.tint}22`, color: b.tint }}>{b.ar}</span>
                      ))}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      <Flame className="mr-0.5 inline h-3 w-3 text-gold" />{f.streak_days} يوم • {f.weekly_prayers} صلاة/أسبوع
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button onClick={() => nudge(f.id)}
                    className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[10px] font-bold transition ${
                      nudged[f.id] ? "bg-primary/15 text-primary" : "bg-gold/15 text-gold"
                    }`}>
                    <Sparkles className="h-3 w-3" />{nudged[f.id] ? "أُرسل" : "شجّعه"}
                  </button>
                  <button onClick={() => removeFriend(f.id)} className="px-1 text-[10px] text-destructive">حذف</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ============ ترتيب الأصدقاء: أسبوعي + كل الأوقات ============ */
const WEEK_METRIC: Record<Metric, { label: string; key: keyof WeeklyRow }> = {
  streak_days: { label: "المواظبة (أيام)", key: "streak_best" },
  weekly_prayers: { label: "صلوات الأسبوع", key: "prayers" },
  challenge_points: { label: "نقاط التحديات", key: "points" },
  azkar_count: { label: "الأذكار", key: "azkar" },
};

function FriendsBoard({ userId, friends, me }: { userId: string; friends: Profile[]; me: Profile | null }) {
  const [mode, setMode] = useState<"week" | "all">("week");
  const [metric, setMetric] = useState<Metric>("weekly_prayers");
  const [rows, setRows] = useState<WeeklyRow[]>([]);
  const [prev, setPrev] = useState<{ name: string; value: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const ids = [userId, ...friends.map((f) => f.id)];
  const key = ids.join(",");

  useEffect(() => {
    if (mode !== "week") return;
    let alive = true;
    setLoading(true);
    const people = new Map<string, Profile>();
    if (me) people.set(userId, me);
    friends.forEach((f) => people.set(f.id, f));
    (async () => {
      const thisWeek = await fetchWeekly(weekStartKey(), ids);
      if (!alive) return;
      setRows(thisWeek);
      if (isFirstDayOfWeek()) {
        const before = await fetchWeekly(previousWeekStartKey(), ids);
        if (!alive) return;
        const top = [...before].sort((a, b) => b.prayers - a.prayers)[0];
        const who = top ? people.get(top.user_id) : null;
        setPrev(top && who ? { name: shownName(who), value: top.prayers } : null);
      } else setPrev(null);
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [mode, key]);

  const people = new Map<string, Profile>();
  if (me) people.set(userId, me);
  friends.forEach((f) => people.set(f.id, f));

  const weekField = WEEK_METRIC[metric].key;
  const ranked = ids
    .map((id) => {
      const row = rows.find((r) => r.user_id === id);
      return { id, person: people.get(id), value: Number((row as any)?.[weekField] ?? 0) };
    })
    .filter((r) => !!r.person)
    .sort((a, b) => b.value - a.value);
  const myRank = ranked.findIndex((r) => r.id === userId);

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1 text-sm font-black text-foreground">
          <Trophy className="h-4 w-4 text-gold" /> ترتيبك مع أصدقائك
        </h3>
      </div>

      <div className="mb-2 flex gap-1 rounded-full bg-muted p-1 text-[11px] font-bold">
        <button onClick={() => setMode("week")}
          className={`flex flex-1 items-center justify-center gap-1 rounded-full px-2 py-1.5 ${mode === "week" ? "bg-card shadow" : "text-muted-foreground"}`}>
          <Flame className="h-3 w-3" /> هذا الأسبوع
        </button>
        <button onClick={() => setMode("all")}
          className={`flex flex-1 items-center justify-center gap-1 rounded-full px-2 py-1.5 ${mode === "all" ? "bg-card shadow" : "text-muted-foreground"}`}>
          <Award className="h-3 w-3" /> كل الأوقات
        </button>
      </div>

      {mode === "all" ? (
        <LeaderboardView
          userId={userId}
          memberIds={friends.length ? ids : []}
          emptyLabel="ضيف صديق الأول عشان تتنافسوا"
          respectVisibility={false}
        />
      ) : (
        <div className="space-y-2">
          {prev && (
            <div className="rounded-xl border border-gold/40 bg-gold/10 p-2 text-center text-[11px] font-bold text-foreground">
              فايز الأسبوع اللي فات: {prev.name} — {prev.value} صلاة
            </div>
          )}

          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {(Object.keys(METRIC_LABEL) as Metric[]).map((m) => (
              <button key={m} onClick={() => setMetric(m)}
                className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                  metric === m ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground"
                }`}>{WEEK_METRIC[m].label}</button>
            ))}
          </div>

          {loading ? (
            <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
          ) : friends.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">ضيف صديق الأول عشان تتنافسوا</p>
          ) : (
            <ul className="space-y-2">
              {ranked.map((r, i) => (
                <li key={r.id} className={`flex items-center justify-between rounded-2xl border p-3 ${
                  r.id === userId ? "border-primary bg-primary/5" : "border-border bg-card"
                }`}>
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                      i === 0 ? "bg-gold/20 text-gold" : i < 3 ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                    }`}>{i + 1}</span>
                    {r.person && <Avatar person={r.person} size={34} />}
                    <span className="truncate text-sm font-bold text-foreground">{r.person ? shownName(r.person) : "—"}</span>
                    {r.id === userId && <span className="shrink-0 rounded-full bg-primary/20 px-2 py-0.5 text-[9px] font-bold text-primary">أنت</span>}
                  </div>
                  <span className="flex items-center gap-1 text-sm font-black text-primary">
                    {r.value}
                    {metric === "streak_days" && <Flame className="h-3.5 w-3.5 text-gold" />}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {myRank >= 0 && ranked.length > 1 && (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-2 text-center text-xs text-primary">
              مركزك الأسبوع ده: <b>{myRank + 1}</b> من {ranked.length}
            </div>
          )}

          <p className="pt-0.5 text-center text-[10px] leading-relaxed text-muted-foreground">
            الأسبوع بيبدأ السبت ١٢ بالليل. ترتيبك الكلي محفوظ في «كل الأوقات» — مفيش تاريخ بيضيع.
          </p>
        </div>
      )}
    </div>
  );
}

/* ============ ختمة القرآن الجماعية ============ */
const JOIN_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeJoinCode(): string {
  let out = "";
  for (let i = 0; i < 6; i++) out += JOIN_CHARS[Math.floor(Math.random() * JOIN_CHARS.length)];
  return out;
}

function KhatmaView({ userId }: { userId: string }) {
  const [mine, setMine] = useState<Khatma[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [juzCount, setJuzCount] = useState(30);
  const [joinInput, setJoinInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [active, setActive] = useState<Khatma | null>(null);
  const [claims, setClaims] = useState<KhatmaClaim[]>([]);
  const [members, setMembers] = useState<Profile[]>([]);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data: ms } = await (supabase as any).from("khatma_members").select("khatma_id").eq("user_id", userId);
    const ids = ((ms as any[]) || []).map((m) => m.khatma_id);
    if (!ids.length) { setMine([]); setLoading(false); return; }
    const { data: ks } = await (supabase as any).from("khatmas").select("*").in("id", ids).order("created_at", { ascending: false });
    setMine(((ks as any[]) || []) as Khatma[]);
    setLoading(false);
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  const openKhatma = useCallback(async (k: Khatma) => {
    setActive(k);
    setClaims([]);
    setMembers([]);
    const [{ data: cs }, { data: ms }] = await Promise.all([
      (supabase as any).from("khatma_claims").select("khatma_id, juz, user_id, status, done_at").eq("khatma_id", k.id),
      (supabase as any).from("khatma_members").select("user_id").eq("khatma_id", k.id),
    ]);
    const list = ((cs as any[]) || []) as KhatmaClaim[];
    setClaims(list);
    const memberIds = ((ms as any[]) || []).map((m) => m.user_id);
    if (memberIds.length) {
      const { data: ps } = await supabase.from("profiles")
        .select("id, username, invite_code, display_name, avatar_id, badge_id, show_in_community, streak_days, weekly_prayers, challenge_points, azkar_count")
        .in("id", memberIds);
      setMembers(((ps as any[]) || []) as Profile[]);
    }
    // الختمة بتخلص لما كل الأجزاء تخلص
    const done = list.filter((c) => c.status === "done").length;
    if (done >= k.total_juz && !k.completed_at) {
      const stamp = new Date().toISOString();
      await (supabase as any).from("khatmas").update({ completed_at: stamp }).eq("id", k.id);
      setActive({ ...k, completed_at: stamp });
    }
  }, []);

  const create = async () => {
    if (busy) return;
    setBusy(true); setMsg(null);
    const row = {
      title: title.trim() || "ختمة أصحابي",
      total_juz: Math.min(30, Math.max(1, juzCount || 30)),
      join_code: makeJoinCode(),
      created_by: userId,
    };
    const { data, error } = await (supabase as any).from("khatmas").insert(row).select("*").single();
    if (error || !data) { setBusy(false); setMsg("تعذّر إنشاء الختمة، جرّب تاني."); return; }
    await (supabase as any).from("khatma_members").insert({ khatma_id: data.id, user_id: userId });
    setBusy(false); setCreating(false); setTitle(""); setJuzCount(30);
    await load();
    void openKhatma(data as Khatma);
  };

  const join = async () => {
    const code = joinInput.trim().toUpperCase();
    if (code.length < 4 || busy) return;
    setBusy(true); setMsg(null);
    const { data, error } = await (supabase as any).rpc("join_khatma", { code });
    setBusy(false);
    if (error || !data) { setMsg("الكود مش صح أو الختمة مش موجودة."); return; }
    setJoinInput("");
    await load();
    const { data: k } = await (supabase as any).from("khatmas").select("*").eq("id", data).maybeSingle();
    if (k) void openKhatma(k as Khatma);
  };

  const claim = async (juz: number) => {
    if (!active) return;
    const mineClaim = claims.find((c) => c.juz === juz);
    if (mineClaim && mineClaim.user_id === userId) {
      // ضغط تاني على جزئي: تمّمه أو سيبه
      if (mineClaim.status === "claimed") {
        await (supabase as any).from("khatma_claims")
          .update({ status: "done", done_at: new Date().toISOString() })
          .eq("khatma_id", active.id).eq("juz", juz);
      } else {
        await (supabase as any).from("khatma_claims")
          .update({ status: "claimed", done_at: null })
          .eq("khatma_id", active.id).eq("juz", juz);
      }
      await openKhatma(active);
      return;
    }
    if (mineClaim) return; // جزء حد تاني
    const { error } = await (supabase as any).from("khatma_claims")
      .insert({ khatma_id: active.id, juz, user_id: userId, status: "claimed" });
    if (error) { setMsg("الجزء ده اتاخد قبلك."); }
    await openKhatma(active);
  };

  const release = async (juz: number) => {
    if (!active) return;
    await (supabase as any).from("khatma_claims").delete()
      .eq("khatma_id", active.id).eq("juz", juz).eq("user_id", userId);
    await openKhatma(active);
  };

  const copyCode = async (code: string) => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  };

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  /* ---------- شاشة الختمة المفتوحة ---------- */
  if (active) {
    const total = active.total_juz;
    const done = claims.filter((c) => c.status === "done").length;
    const taken = claims.length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const byId = new Map<string, Profile>(members.map((m) => [m.id, m]));
    const complete = done >= total;

    return (
      <div className="space-y-3">
        <button onClick={() => { setActive(null); setMsg(null); load(); }}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> عودة للختمات
        </button>

        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-black text-foreground">{active.title}</h3>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {done} من {total} جزء خلصوا · {taken} محجوز
              </p>
            </div>
            <button onClick={() => copyCode(active.join_code)}
              className="flex shrink-0 items-center gap-1 rounded-lg bg-card px-2 py-1 text-[10px] font-bold text-primary">
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              <span className="font-mono tracking-widest">{active.join_code}</span>
            </button>
          </div>

          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--primary)_16%,transparent)]">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
          </div>

          {members.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {members.map((m) => (
                <span key={m.id} className="flex items-center gap-1 rounded-full bg-card px-2 py-1 text-[10px] font-bold text-foreground">
                  <Avatar person={m} size={16} /> {shownName(m)}
                </span>
              ))}
            </div>
          )}
        </div>

        {complete && (
          <div className="rounded-2xl border border-gold/50 bg-gold/12 p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-sm font-black text-foreground">
              <Sparkles className="h-4 w-4 text-gold" /> تمت الختمة
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">تقبّل الله منكم جميعاً.</p>
          </div>
        )}

        {msg && <p className="rounded-xl bg-destructive/10 p-2 text-center text-[11px] font-bold text-destructive">{msg}</p>}

        <div className="rounded-2xl border border-border bg-card p-3">
          <p className="mb-2 text-[11px] leading-relaxed text-muted-foreground">
            اضغط جزء فاضي تحجزه، واضغط تاني عليه لما تخلصه. الأجزاء اللي حد تاني حجزها بتبان باسمه.
          </p>
          <div className="grid grid-cols-6 gap-1.5">
            {Array.from({ length: total }, (_, i) => i + 1).map((j) => {
              const c = claims.find((x) => x.juz === j);
              const isMine = c?.user_id === userId;
              const owner = c ? byId.get(c.user_id) : null;
              const label = c && !isMine && owner ? shownName(owner).trim()[0] : "";
              return (
                <button key={j} onClick={() => claim(j)}
                  onContextMenu={(e) => { if (isMine) { e.preventDefault(); release(j); } }}
                  title={c ? `${shownName(owner ?? { username: "" })}` : "متاح"}
                  className={`flex h-11 flex-col items-center justify-center rounded-xl border text-[11px] font-black transition ${
                    isMine
                      ? c?.status === "done"
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-gold bg-gold/20 text-foreground"
                      : c
                        ? "border-border bg-muted text-muted-foreground"
                        : "border-border bg-card text-foreground hover:border-primary/50"
                  }`}>
                  <span className="leading-none">{j}</span>
                  {isMine && c?.status === "done" && <Check className="mt-0.5 h-2.5 w-2.5" />}
                  {!isMine && label && <span className="mt-0.5 text-[8px] font-bold leading-none opacity-70">{label}</span>}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-center text-[10px] text-muted-foreground">ضغطة طويلة على جزءك بترجّعه متاح.</p>
        </div>
      </div>
    );
  }

  /* ---------- قايمة الختمات ---------- */
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-black text-foreground">ختمة قرآن جماعية</h3>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          انت وأصحابك تقتسموا الأجزاء، وشريط واحد يبين الختمة وصلت فين. الختمة بتظهر لأعضائها بس.
        </p>
        {!creating ? (
          <button onClick={() => setCreating(true)}
            className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl bg-primary py-2 text-xs font-bold text-primary-foreground">
            <Plus className="h-3.5 w-3.5" /> ابدأ ختمة
          </button>
        ) : (
          <div className="mt-3 space-y-2">
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={40}
              placeholder="اسم الختمة — ختمة أصحابي"
              className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs outline-none focus:border-primary" />
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-muted-foreground">عدد الأجزاء</span>
              <input type="number" min={1} max={30} value={juzCount}
                onChange={(e) => setJuzCount(Number(e.target.value))}
                className="w-20 rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary" />
              <div className="flex gap-1">
                {[5, 10, 30].map((n) => (
                  <button key={n} onClick={() => setJuzCount(n)}
                    className={`rounded-full border px-2 py-1 text-[10px] font-bold ${juzCount === n ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground"}`}>{n}</button>
                ))}
              </div>
            </div>
            <div className="flex gap-1.5">
              <button onClick={create} disabled={busy}
                className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-primary py-2 text-xs font-bold text-primary-foreground disabled:opacity-60">
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "ابدأ"}
              </button>
              <button onClick={() => { setCreating(false); setMsg(null); }}
                className="rounded-lg border border-border px-3 py-2 text-xs font-bold text-muted-foreground">إلغاء</button>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-card p-4">
        <h3 className="mb-2 flex items-center gap-1 text-sm font-black text-foreground">
          <UserPlus className="h-4 w-4 text-primary" /> انضم بكود
        </h3>
        <div className="flex gap-1.5">
          <input value={joinInput} onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
            placeholder="كود الختمة" maxLength={8}
            className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-mono tracking-widest outline-none focus:border-primary" />
          <button onClick={join} disabled={busy || joinInput.trim().length < 4}
            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground disabled:opacity-50">
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "انضم"}
          </button>
        </div>
        {msg && <p className="mt-2 rounded-lg bg-destructive/10 p-2 text-center text-[11px] font-bold text-destructive">{msg}</p>}
      </div>

      {mine.length === 0 ? (
        <p className="rounded-xl bg-muted/30 p-4 text-center text-xs text-muted-foreground">
          مفيش ختمة لسه. ابدأ واحدة وابعت الكود لأصحابك.
        </p>
      ) : (
        <ul className="space-y-2">
          {mine.map((k) => (
            <li key={k.id}>
              <button onClick={() => openKhatma(k)}
                className="flex w-full items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3 text-start">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-bold text-foreground">{k.title}</span>
                    {k.completed_at && <span className="shrink-0 rounded-full bg-gold/20 px-1.5 py-0.5 text-[9px] font-bold text-gold">تمت</span>}
                  </div>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    {k.total_juz} جزء · كود <span className="font-mono font-black tracking-widest text-primary">{k.join_code}</span>
                  </p>
                </div>
                <ArrowLeft className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ============ Challenges ============ */
function ChallengesView({ userId }: { userId: string }) {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [progress, setProgress] = useState<Progress[]>([]);
  const [stats, setStats] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const now = new Date().toISOString();
    const [{ data: ch }, { data: pr }, { data: me }] = await Promise.all([
      (supabase as any).from("challenges").select("*").gte("ends_at", now).order("ends_at"),
      supabase.from("user_challenge_progress").select("challenge_id, progress, completed_at").eq("user_id", userId),
      supabase.from("profiles").select("streak_days, weekly_prayers, azkar_count").eq("id", userId).maybeSingle(),
    ]);
    setChallenges((ch as any) || []);
    setProgress((pr as any) || []);
    setStats((me as any) || {});
    setLoading(false);
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  // التقدم بيتحسب من أرقامه الحقيقية، والنقاط بتُمنح مرة واحدة لما يوصل للهدف
  const valueOf = (c: Challenge) => {
    const m = c.metric || "weekly_prayers";
    return Math.max(0, Math.floor(Number((stats as any)[m] ?? 0)));
  };

  const claim = useCallback(async (c: Challenge) => {
    const cur = progress.find((p) => p.challenge_id === c.id);
    if (cur?.completed_at) return;
    if (valueOf(c) < c.target) return;
    await supabase.from("user_challenge_progress").upsert({
      user_id: userId, challenge_id: c.id, progress: c.target,
      completed_at: new Date().toISOString(),
    }, { onConflict: "user_id,challenge_id" });
    const { data: p } = await supabase.from("profiles").select("challenge_points").eq("id", userId).maybeSingle();
    await supabase.from("profiles")
      .update({ challenge_points: ((p as any)?.challenge_points ?? 0) + c.points })
      .eq("id", userId);
    load();
  }, [progress, stats, userId, load]);

  useEffect(() => {
    if (loading) return;
    challenges.forEach((c) => {
      const cur = progress.find((p) => p.challenge_id === c.id);
      if (!cur?.completed_at && valueOf(c) >= c.target) void claim(c);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, challenges, progress]);

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-3">
      {challenges.length === 0 && (
        <p className="py-6 text-center text-sm text-muted-foreground">لا توجد تحديات نشطة حالياً</p>
      )}
    <ul className="space-y-3">
      {challenges.map((c) => {
        const cur = Math.min(valueOf(c), c.target);
        const done = cur >= c.target;
        const metricLabel = (c.metric || "weekly_prayers") === "streak_days"
          ? "يوم مواظبة" : (c.metric === "azkar_count" ? "ذكر" : "صلاة");
        return (
          <li key={c.id} className={`rounded-2xl border p-4 ${done ? "border-gold/40 bg-gold/5" : "border-border bg-card"}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <h4 className="text-sm font-black text-foreground">{c.title}</h4>
                <p className="mt-1 text-xs text-muted-foreground">{c.description}</p>
                {(c as any).prize && (
                  <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-bold text-gold">
                    <Award className="h-3 w-3" /> الجائزة: {(c as any).prize}
                  </p>
                )}
              </div>
              <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-1 text-[10px] font-bold text-primary">
                <Award className="h-3 w-3" />+{c.points}
              </span>
            </div>
            <div className="mt-3">
              <div className="mb-1 flex justify-between text-[10px] text-muted-foreground">
                <span>{cur} / {c.target} {metricLabel}</span>
                <span>{done ? "تم" : "من أرقامك الحقيقية"}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div className={`h-full transition-all ${done ? "bg-gold" : "bg-primary"}`} style={{ width: `${(cur / c.target) * 100}%` }} />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
    </div>
  );
}

/* ============ Share card ============ */
function ShareView({ userId }: { userId: string }) {
  const [me, setMe] = useState<Profile | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle().then(({ data }) => setMe(data as any));
  }, [userId]);

  const generateCard = async (): Promise<string | null> => {
    if (!me) return null;
    setDownloading(true);
    const canvas = document.createElement("canvas");
    canvas.width = 1080; canvas.height = 1080;
    const ctx = canvas.getContext("2d")!;
    // Gradient bg
    const g = ctx.createLinearGradient(0, 0, 1080, 1080);
    g.addColorStop(0, "#0f766e"); g.addColorStop(1, "#134e4a");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1080);
    // Decorative circle
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.beginPath(); ctx.arc(900, 180, 220, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(150, 950, 260, 0, Math.PI*2); ctx.fill();

    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 44px 'Tajawal', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("صلاتك", 540, 140);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 72px 'Tajawal', sans-serif";
    ctx.fillText(me.username, 540, 260);

    ctx.font = "36px 'Tajawal', sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.fillText("رحلتي مع الصلاة", 540, 320);

    // Stats boxes
    const stats = [
      { label: "أيام مواظبة", value: String(me.streak_days) },
      { label: "صلوات الأسبوع", value: String(me.weekly_prayers) },
      { label: "نقاط التحديات", value: String(me.challenge_points) },
      { label: "الأذكار", value: String(me.azkar_count) },
    ];
    stats.forEach((s, i) => {
      const x = 120 + (i % 2) * 460;
      const y = 420 + Math.floor(i / 2) * 220;
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.beginPath(); (ctx as any).roundRect?.(x, y, 400, 180, 24); ctx.fill();
      ctx.fillStyle = "#fbbf24"; ctx.font = "bold 80px 'Tajawal', sans-serif";
      ctx.fillText(s.value, x + 200, y + 100);
      ctx.fillStyle = "#ffffff"; ctx.font = "28px 'Tajawal', sans-serif";
      ctx.fillText(s.label, x + 200, y + 150);
    });

    ctx.fillStyle = "#fbbf24"; ctx.font = "bold 32px 'Amiri', serif";
    ctx.fillText("﴿ إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا ﴾", 540, 900);
    ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.font = "26px 'Tajawal', sans-serif";
    ctx.fillText("النساء ١٠٣", 540, 950);
    ctx.fillText("salati-peaceful-prayers.lovable.app", 540, 1020);

    setDownloading(false);
    return canvas.toDataURL("image/png");
  };

  const download = async () => {
    const url = await generateCard();
    if (!url) return;
    const a = document.createElement("a");
    a.href = url; a.download = `salati-${me?.username}.png`; a.click();
  };

  const share = async () => {
    const url = await generateCard();
    if (!url || !me) return;
    try {
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], `salati-${me.username}.png`, { type: "image/png" });
      if ((navigator as any).canShare?.({ files: [file] })) {
        await (navigator as any).share({ files: [file], title: "رحلتي مع الصلاة", text: "شاهد إنجازي في تطبيق صلاتك 🤍" });
      } else download();
    } catch { download(); }
  };

  if (!me) return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-br from-teal-700 to-teal-900 p-6 text-white shadow-xl">
        <div className="text-center">
          <p className="text-xs font-bold text-gold-300 opacity-90">صلاتك</p>
          <h2 className="mt-1 text-2xl font-black">{me.username}</h2>
          <p className="text-xs opacity-80">رحلتي مع الصلاة</p>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <StatBox value={me.streak_days} label="أيام مواظبة" icon={Flame} />
          <StatBox value={me.weekly_prayers} label="صلوات الأسبوع" icon={Sparkles} />
          <StatBox value={me.challenge_points} label="نقاط تحديات" icon={Trophy} />
          <StatBox value={me.azkar_count} label="الأذكار" icon={BookOpen} />
        </div>
        <p className="mt-4 text-center text-sm font-arabic">﴿ إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا ﴾</p>
      </div>

      <div className="flex gap-2">
        <button onClick={share} disabled={downloading}
          className="flex-1 rounded-xl bg-primary py-3 text-sm font-bold text-primary-foreground disabled:opacity-50">
          {downloading ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : <><Share2 className="mr-1 inline h-4 w-4" /> مشاركة البطاقة</>}
        </button>
        <button onClick={download} disabled={downloading}
          className="rounded-xl border border-border bg-card px-4 py-3 text-sm font-bold text-foreground disabled:opacity-50">
          تنزيل
        </button>
      </div>
    </div>
  );
}

function StatBox({ value, label, icon: Icon }: { value: number; label: string; icon: any }) {
  return (
    <div className="rounded-xl bg-white/10 p-3 text-center">
      <Icon className="mx-auto h-4 w-4 text-yellow-300" />
      <div className="text-2xl font-black text-yellow-300">{value}</div>
      <div className="text-[10px] opacity-90">{label}</div>
    </div>
  );
}