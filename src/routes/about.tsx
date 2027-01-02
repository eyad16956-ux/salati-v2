import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Heart, Lightbulb, Loader2, Moon, Pencil, Save, Send, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { apiUrl } from "@/lib/api";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "من نحن — صلاتك" },
      { name: "description", content: "تعرّف على تطبيق صلاتك وفريقه، وأرسل اقتراحك لتطوير التطبيق — يقوم فريقنا بمراجعة الاقتراحات واعتمادها." },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "من نحن — صلاتك" },
      { property: "og:description", content: "تعرّف على تطبيق صلاتك وفريقه، وأرسل اقتراحك لتطوير التطبيق." },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "من نحن — صلاتك" },
      { name: "twitter:description", content: "تعرّف على تطبيق صلاتك وفريقه، وأرسل اقتراحك لتطوير التطبيق." },
    ],
  }),
  component: AboutPage,
});

type Lang = "ar" | "en";

interface SuggestionRow {
  id: string;
  username: string | null;
  title: string;
  body: string;
  status: string;
  created_at: string;
  user_id: string | null;
}

const L = {
  back: { ar: "رجوع", en: "Back" },
  title: { ar: "من نحن", en: "About Us" },
  heroTitle: { ar: "صلاتك", en: "Salah" },
  heroTag: { ar: "رفيقك في طاعتك", en: "Your prayer companion" },
  aboutBody: {
    ar: "صلاتك تطبيق هادئ وبسيط يساعدك على المحافظة على صلاتك في وقتها، مع أذكارك اليومية والقرآن الكريم والتحديات الروحية. هدفنا أن نجعل كل صلاة خطوة في رحلتك، بلا إعلانات ولا تشتيت.",
    en: "Salah is a calm, simple companion that helps you keep your five daily prayers on time, with daily dhikr, the Quran, and spiritual challenges. Our goal is to make every prayer a step in your journey — no ads, no distractions.",
  },
  createdBy: { ar: "تطوير وإشراف", en: "Created & maintained by" },
  suggestionsTitle: { ar: "اقتراحاتكم تساعدنا", en: "Your suggestions help us" },
  suggestionsSub: { ar: "لك فكرة أو ميزة تحب إضافتها؟ اكتبها لنا، وسنراجعها ونعتمد أفضل الاقتراحات في التحديثات القادمة.", en: "Have an idea or a feature you'd love to see? Send it to us — we review every suggestion and implement the best ones." },
  yourName: { ar: "اسمك (اختياري)", en: "Your name (optional)" },
  sugTitle: { ar: "عنوان الاقتراح", en: "Suggestion title" },
  sugBody: { ar: "اكتب اقتراحك بالتفصيل...", en: "Describe your suggestion..." },
  sendSug: { ar: "إرسال الاقتراح", en: "Send suggestion" },
  sentThanks: { ar: "شكراً لك! وصلنا اقتراحك وسنراجعه قريباً ❤️", en: "Thank you! We received your suggestion ❤️" },
  err: { ar: "مقدرناش نبعت الاقتراح دلوقتي. اتأكد من الاتصال وجرّب تاني.", en: "We couldn't send your suggestion right now. Check your connection and try again." },
  mineTitle: { ar: "اقتراحك الحالي", en: "Your current suggestion" },
  timeLeft: { ar: "باقي للتعديل", en: "Editable for" },
  editBtn: { ar: "تعديل", en: "Edit" },
  deleteBtn: { ar: "حذف", en: "Delete" },
  saveBtn: { ar: "حفظ التعديل", en: "Save" },
  cancelBtn: { ar: "إلغاء", en: "Cancel" },
  confirmDelete: { ar: "متأكد إنك عايز تمسحه؟", en: "Delete this suggestion?" },
  yesDelete: { ar: "أيوه امسح", en: "Yes, delete" },
  expiredNote: { ar: "خلص وقت التعديل (١٥ دقيقة). الاقتراح محفوظ عندنا زي ما هو.", en: "The 15-minute edit window has passed. Your suggestion stays saved as it is." },
  deletedMsg: { ar: "تم مسح الاقتراح ✅", en: "Suggestion deleted ✅" },
  updatedMsg: { ar: "تم تعديل الاقتراح ✅", en: "Suggestion updated ✅" },
  approvedList: { ar: "مقترحات اعتمدها الفريق", en: "Approved suggestions" },
  mySuggestions: { ar: "اقتراحاتي", en: "My suggestions" },
  statusApproved: { ar: "معتمد ✓", en: "Approved ✓" },
  statusPending: { ar: "قيد المراجعة", en: "Under review" },
  statusDeclined: { ar: "غير معتمد", en: "Declined" },
  empty: { ar: "لا توجد اقتراحات معتمدة بعد — كن أول من يقترح!", en: "No approved suggestions yet — be the first!" },
  anon: { ar: "زائر", en: "Guest" },
  sending: { ar: "جاري الإرسال...", en: "Sending..." },
};

function AboutPage() {
  const navigate = useNavigate();
  const [lang, setLang] = useState<Lang>("ar");
  const [items, setItems] = useState<SuggestionRow[]>([]);
  const [myId, setMyId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  // اقتراح المستخدم القابل للتعديل خلال 15 دقيقة (المفتاح محفوظ في متصفحه بس)
  type Pending = { id: string; token: string; title: string; body: string; expiresAt: string };
  const [pending, setPending] = useState<Pending | null>(null);
  const [left, setLeft] = useState(0);
  const [editing, setEditing] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [eTitle, setETitle] = useState("");
  const [eBody, setEBody] = useState("");
  const [eBusy, setEBusy] = useState(false);
  const [eMsg, setEMsg] = useState("");

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem("salah:settings:v1") || "{}");
      if (s.lang === "en") setLang("en");
    } catch {}
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const load = useCallback(async () => {
    const { data: ud } = await supabase.auth.getUser();
    setMyId(ud?.user?.id ?? null);
    const { data } = await supabase
      .from("suggestions")
      .select("id, username, title, body, status, created_at, user_id")
      .eq("kind", "suggestion")
      .order("created_at", { ascending: false })
      .limit(50);
    setItems((data as any) || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim() || busy) return;
    setBusy(true); setMsg("");
    try {
      // الزائر بيبعت من غير حساب: الطلب بيروح للوركر اللي بيحط الحد ويرجّع رسالة واضحة.
      let token = "";
      try {
        const { data } = await supabase.auth.getSession();
        token = data?.session?.access_token || "";
      } catch {}
      const sugToken = newToken();
      const res = await fetch(apiUrl("/api/public/suggestions"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ title: title.trim(), body: body.trim(), name: name.trim(), token: sugToken }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setMsg(data?.message || L.err[lang]);
        return;
      }
      if (data.id) {
        savePending({
          id: data.id,
          token: sugToken,
          title: title.trim() || body.trim().slice(0, 80),
          body: body.trim(),
          expiresAt: data.expires_at,
        });
      }
      setMsg(data?.message || L.sentThanks[lang]);
      setTitle(""); setBody(""); setName("");
      load();
    } catch {
      setMsg(L.err[lang]);
    } finally {
      setBusy(false);
    }
  };

  const STORE_KEY = "salah:sug:last";
  const newToken = () => {
    const b = new Uint8Array(24);
    crypto.getRandomValues(b);
    return Array.from(b).map((x) => x.toString(16).padStart(2, "0")).join("");
  };
  const savePending = (p: Pending | null) => {
    setPending(p);
    try {
      if (p) localStorage.setItem(STORE_KEY, JSON.stringify({ id: p.id, token: p.token, expiresAt: p.expiresAt }));
      else localStorage.removeItem(STORE_KEY);
    } catch {}
  };

  // استرجاع الاقتراح القابل للتعديل لو المستخدم رجع للصفحة في نفس المتصفح
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let stored: { id: string; token: string; expiresAt: string } | null = null;
      try {
        stored = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      } catch {}
      if (!stored?.id || !stored?.token) return;
      try {
        const res = await fetch(apiUrl("/api/public/suggestions/status"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: stored.id, token: stored.token }),
        });
        const data = await res.json().catch(() => null);
        if (cancelled) return;
        if (data?.ok && data.suggestion) {
          setPending({
            id: data.suggestion.id,
            token: stored.token,
            title: data.suggestion.title || "",
            body: data.suggestion.body || "",
            expiresAt: data.suggestion.expires_at,
          });
        } else {
          try { localStorage.removeItem(STORE_KEY); } catch {}
        }
      } catch {}
    })();
    return () => { cancelled = true; };
  }, []);

  // العدّاد
  useEffect(() => {
    if (!pending) { setLeft(0); return; }
    const tick = () => {
      const ms = new Date(pending.expiresAt).getTime() - Date.now();
      setLeft(Math.max(0, Math.floor(ms / 1000)));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [pending]);

  const canEdit = !!pending && left > 0;
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  const startEdit = () => {
    if (!pending) return;
    setETitle(pending.title);
    setEBody(pending.body);
    setEditing(true);
    setConfirmDel(false);
    setEMsg("");
  };

  const saveEdit = async () => {
    if (!pending || eBusy) return;
    setEBusy(true); setEMsg("");
    try {
      const res = await fetch(apiUrl("/api/public/suggestions/update"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: pending.id, token: pending.token, title: eTitle.trim(), body: eBody.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) { setEMsg(data?.message || L.err[lang]); return; }
      setPending({ ...pending, title: eTitle.trim() || eBody.trim().slice(0, 80), body: eBody.trim() });
      setEditing(false);
      setMsg(L.updatedMsg[lang]);
      load();
    } catch {
      setEMsg(L.err[lang]);
    } finally {
      setEBusy(false);
    }
  };

  const doDelete = async () => {
    if (!pending || eBusy) return;
    setEBusy(true); setEMsg("");
    try {
      const res = await fetch(apiUrl("/api/public/suggestions/delete"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: pending.id, token: pending.token }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) { setEMsg(data?.message || L.err[lang]); return; }
      savePending(null);
      setEditing(false);
      setConfirmDel(false);
      setMsg(L.deletedMsg[lang]);
      load();
    } catch {
      setEMsg(L.err[lang]);
    } finally {
      setEBusy(false);
    }
  };

  const t = (k: keyof typeof L) => L[k][lang];
  const approved = items.filter((s) => s.status === "approved");
  const mine = items.filter((s) => s.user_id && s.user_id === myId && s.status !== "approved");

  const badge = (status: string) => {
    if (status === "approved") return "bg-primary/15 text-primary";
    if (status === "declined") return "bg-destructive/15 text-destructive";
    return "bg-gold/15 text-gold";
  };

  return (
    <div className="min-h-screen bg-background pb-16" dir={lang === "ar" ? "rtl" : "ltr"}>
      <header className="sticky top-0 z-10 border-b border-border bg-card/95 backdrop-blur px-4 py-3">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <button onClick={() => navigate({ to: "/" })} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-accent" aria-label={t("back")}>
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="text-base font-black">{t("title")}</h1>
          <div className="w-9" />
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 p-4">
        {/* Hero / About */}
        <section className="overflow-hidden rounded-3xl border border-border bg-card p-6 text-center shadow-[var(--shadow-card)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-primary-soft">
            <Moon className="h-8 w-8 text-primary" />
          </div>
          <h2 className="mt-3 text-2xl font-black text-primary">{t("heroTitle")}</h2>
          <p className="text-xs font-bold text-muted-foreground">{t("heroTag")}</p>
          <p className="mt-4 text-sm leading-7 text-foreground">{t("aboutBody")}</p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-2">
            <Heart className="h-4 w-4 text-gold" />
            <span className="text-xs text-muted-foreground">{t("createdBy")}</span>
            <span className="text-sm font-black text-gold">Eyad</span>
          </div>
        </section>

        {/* Suggestions form */}
        <section className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Lightbulb className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-black text-foreground">{t("suggestionsTitle")}</h3>
              <p className="text-[11px] text-muted-foreground">{t("suggestionsSub")}</p>
            </div>
          </div>
          <form onSubmit={submit} className="mt-4 space-y-2.5">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("yourName")}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
            <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder={t("sugTitle")}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
            <textarea value={body} onChange={(e) => setBody(e.target.value)} required rows={4} placeholder={t("sugBody")}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
            <button type="submit" disabled={busy || !title.trim() || !body.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-sm font-bold text-primary-foreground shadow disabled:opacity-50">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {busy ? t("sending") : t("sendSug")}
            </button>
          </form>
          {msg && <p className="mt-3 text-center text-xs font-bold text-primary">{msg}</p>}

          {pending && (
            <div className="mt-4 rounded-2xl border border-primary/25 bg-primary-soft/40 p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-black text-primary">{t("mineTitle")}</span>
                {canEdit ? (
                  <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-bold text-primary">
                    {t("timeLeft")} {mmss(left)}
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-muted-foreground">{t("expiredNote")}</span>
                )}
              </div>

              {editing ? (
                <div className="space-y-2">
                  <input value={eTitle} onChange={(e) => setETitle(e.target.value)} placeholder={t("sugTitle")}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
                  <textarea value={eBody} onChange={(e) => setEBody(e.target.value)} rows={4} placeholder={t("sugBody")}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
                  <div className="flex gap-2">
                    <button type="button" onClick={saveEdit} disabled={eBusy || eBody.trim().length < 8}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-primary py-2 text-xs font-bold text-primary-foreground disabled:opacity-50">
                      {eBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                      {t("saveBtn")}
                    </button>
                    <button type="button" onClick={() => { setEditing(false); setEMsg(""); }}
                      className="rounded-full border border-border px-4 py-2 text-xs font-bold text-foreground">
                      {t("cancelBtn")}
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-bold text-foreground">{pending.title}</p>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-6 text-muted-foreground">{pending.body}</p>
                  {canEdit && (
                    <div className="mt-3 flex gap-2">
                      {confirmDel ? (
                        <>
                          <span className="flex-1 self-center text-[11px] font-bold text-destructive">{t("confirmDelete")}</span>
                          <button type="button" onClick={doDelete} disabled={eBusy}
                            className="rounded-full bg-destructive px-3 py-1.5 text-[11px] font-bold text-destructive-foreground disabled:opacity-50">
                            {t("yesDelete")}
                          </button>
                          <button type="button" onClick={() => setConfirmDel(false)}
                            className="rounded-full border border-border px-3 py-1.5 text-[11px] font-bold">
                            {t("cancelBtn")}
                          </button>
                        </>
                      ) : (
                        <>
                          <button type="button" onClick={startEdit}
                            className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[11px] font-bold text-foreground">
                            <Pencil className="h-3 w-3" /> {t("editBtn")}
                          </button>
                          <button type="button" onClick={() => setConfirmDel(true)}
                            className="flex items-center gap-1.5 rounded-full border border-destructive/40 px-3 py-1.5 text-[11px] font-bold text-destructive">
                            <Trash2 className="h-3 w-3" /> {t("deleteBtn")}
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
              {eMsg && <p className="mt-2 text-center text-[11px] font-bold text-destructive">{eMsg}</p>}
            </div>
          )}
        </section>

        {/* Approved suggestions */}
        <section className="rounded-3xl border border-border bg-card p-5">
          <h3 className="mb-3 text-sm font-black text-foreground">✅ {t("approvedList")}</h3>
          {approved.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">{t("empty")}</p>
          ) : (
            <ul className="space-y-2">
              {approved.map((s) => (
                <li key={s.id} className="rounded-2xl border border-border bg-background p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-foreground">{s.title}</span>
                    <span className="shrink-0 text-[10px] font-bold text-muted-foreground">{s.username || t("anon")}</span>
                  </div>
                  <p className="mt-1 text-xs leading-6 text-muted-foreground">{s.body}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* My suggestions (logged in) */}
        {myId && mine.length > 0 && (
          <section className="rounded-3xl border border-border bg-card p-5">
            <h3 className="mb-3 text-sm font-black text-foreground">📬 {t("mySuggestions")}</h3>
            <ul className="space-y-2">
              {mine.map((s) => (
                <li key={s.id} className="rounded-2xl border border-border bg-background p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-foreground">{s.title}</span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold ${badge(s.status)}`}>
                      {s.status === "declined" ? t("statusDeclined") : t("statusPending")}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-6 text-muted-foreground">{s.body}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="text-center text-[10px] text-muted-foreground">صلاتك · صُنع بحب ❤️</p>
      </main>
    </div>
  );
}
