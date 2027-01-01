import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Heart, Lightbulb, Loader2, Moon, Send } from "lucide-react";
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
      const res = await fetch(apiUrl("/api/public/suggestions"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ title: title.trim(), body: body.trim(), name: name.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setMsg(data?.message || L.err[lang]);
        return;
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
