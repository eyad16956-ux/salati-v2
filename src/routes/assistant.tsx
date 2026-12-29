import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ASSISTANT_NAME } from "@/lib/assistant-config";
import { apiUrl } from "@/lib/api";
import { getSettings, setSettings as persistSettings } from "@/lib/storage";
import bayanIcon from "@/assets/bayan-icon.jpg";
import {
  Send, Loader2, Plus, Trash2, Menu, ArrowRight, LogOut, MessageCircle, Moon, Sun,
} from "lucide-react";
import { BotanicalBackdrop, LeafBranch } from "@/components/botanical";

export const Route = createFileRoute("/assistant")({ component: AssistantPage });

type Thread = { id: string; title: string; updated_at: string };
type Message = { id: string; role: "user" | "assistant"; content: string };

const WELCOME = `السلام عليكم ورحمة الله
أنا ${ASSISTANT_NAME} في تطبيق صلاتك. أساعدك في تنظيم يومك وعباداتك، وأقدّم دعماً لطيفاً وقت الضيق، وأذكّرك بخطوات عملية صغيرة تناسب حالك.

ملاحظة: لست مفتياً ولا عالماً دينياً — في الأحكام والمسائل الشرعية المهمة راجع عالماً موثوقاً أو دار الإفتاء.`;

const TRIAL_LIMIT = 5;

/* ---------------- shared assistant top bar ---------------- */
/** Same bar as the rest of the app: back on the left, identity in the centre,
 *  theme on the right, cream wash and a leaf branch on the corner. */
function AssistantTopBar({ subtitle, onMenu }: { subtitle: string; onMenu?: () => void }) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    try { setDark(!!getSettings().dark); } catch {}
  }, []);
  const toggleTheme = () => {
    try {
      const next = { ...getSettings(), dark: !dark };
      persistSettings(next);
      document.documentElement.classList.toggle("dark", next.dark);
      setDark(next.dark);
    } catch {}
  };
  return (
    <header className="sticky top-0 z-20 overflow-hidden border-b border-border" style={{ background: "var(--background)" }}>
      <svg aria-hidden="true" viewBox="0 0 390 130" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
        <path d="M0 0 H390 V54 C 300 100 150 108 0 74 Z" fill="var(--leaf-wash)" />
      </svg>
      <LeafBranch variant="pair" className="pointer-events-none absolute -left-3 -top-3 h-24 w-20" opacity={0.6} />
      <div dir="ltr" className="relative mx-auto flex max-w-2xl items-center justify-between gap-2 px-3 py-2.5">
        <div className="flex shrink-0 items-center gap-1">
          {onMenu && (
            <button
              onClick={onMenu}
              className="flex h-9 w-9 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-foreground/10 md:hidden"
              aria-label="المحادثات"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <Link to="/" className="flex h-9 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-bold text-foreground/80 transition-colors hover:bg-foreground/10">
            <ArrowRight className="h-4 w-4" /> التطبيق
          </Link>
        </div>
        <div className="flex min-w-0 items-center gap-2" dir="rtl">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10">
            <img src={bayanIcon} alt={ASSISTANT_NAME} className="h-9 w-9 rounded-full object-cover" />
          </div>
          <div className="min-w-0 text-right">
            <h1 className="truncate text-[15px] font-black" style={{ color: "var(--brand-text)" }}>{ASSISTANT_NAME}</h1>
            <p className="truncate text-[9px] font-bold" style={{ color: "var(--brand-text)", opacity: .65 }}>{subtitle}</p>
          </div>
        </div>
        <button
          onClick={toggleTheme}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-foreground/10"
          aria-label="Toggle dark mode"
        >
          {dark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}


function useSession() {
  const [state, setState] = useState<{ loading: boolean; userId: string | null }>({ loading: true, userId: null });
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setState({ loading: false, userId: data.session?.user.id ?? null });
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setState({ loading: false, userId: session?.user.id ?? null });
    });
    return () => sub.subscription.unsubscribe();
  }, []);
  return state;
}

function AssistantPage() {
  const navigate = useNavigate();
  const { loading, userId } = useSession();

  // The assistant page is reached directly (menu / deep link), so it applies the
  // saved light-dark choice itself — same source of truth as the main app.
  useEffect(() => {
    try {
      document.documentElement.classList.toggle("dark", !!getSettings().dark);
    } catch {}
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  if (!userId) return <TrialChat />;
  return <ChatShell userId={userId} />;
}

function TrialChat() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const userMsgCount = messages.filter((m) => m.role === "user").length;
  const remaining = Math.max(0, TRIAL_LIMIT - userMsgCount);
  const limitReached = remaining === 0;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);
  useEffect(() => { inputRef.current?.focus(); }, []);

  async function send() {
    const text = input.trim();
    if (!text || sending || limitReached) return;
    setError(null);
    setSending(true);
    setInput("");
    const nextMessages = [...messages, { id: `u-${Date.now()}`, role: "user", content: text } as Message];
    setMessages(nextMessages);
    try {
      const history = nextMessages.slice(0, -1).map((m) => ({ role: m.role, content: m.content }));
      const res = await fetch(apiUrl("/api/chat"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trial: true, message: text, history }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        if (j.error === "credits") throw new Error("انتهى الرصيد المجاني للمساعد حالياً.");
        if (j.error === "rate") throw new Error("عدد كبير من الطلبات. جرّب بعد قليل.");
        throw new Error("تعذّر الاتصال بالمساعد");
      }
      const { reply } = (await res.json()) as { reply: string };
      setMessages((m) => [...m, { id: `a-${Date.now()}`, role: "assistant", content: reply }]);
    } catch (e: any) {
      setError(e?.message || "خطأ");
      setMessages((m) => m.filter((x) => x.content !== text || x.role !== "user"));
      setInput(text);
    } finally {
      setSending(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }

  return (
    <div className="relative isolate flex min-h-screen flex-col bg-background text-foreground" dir="rtl">
      <BotanicalBackdrop />
      <AssistantTopBar subtitle={`تجربة مجانية · ${remaining}/${TRIAL_LIMIT} رسائل متبقية`} />

      <div className="border-b border-gold/40 bg-card px-4 py-2 dark:border-gold/25 dark:bg-transparent text-center text-[11px] text-foreground">
        سجّل الدخول لتحفظ محادثاتك وتحصل على تجربة كاملة بدون حدود ·{" "}
        <button onClick={() => navigate({ to: "/auth" })} className="font-bold text-primary underline">تسجيل الدخول</button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6" style={{ paddingBottom: "8rem" }}>
        <div className="mx-auto max-w-2xl space-y-4">
          {messages.length === 0 && (
            <>
              <AssistantBubble content={WELCOME} />
              <QuickPrompts onPick={(p) => setInput(p)} />
            </>
          )}
          {messages.map((m) => m.role === "user"
            ? <UserBubble key={m.id} content={m.content} />
            : <AssistantBubble key={m.id} content={m.content} />
          )}
          {sending && (
            <div className="flex items-center gap-2 px-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{ASSISTANT_NAME} يفكّر...</span>
            </div>
          )}
          {error && <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">{error}</div>}
          {limitReached && (
            <div className="rounded-2xl border border-gold/40 bg-gold/10 p-4 text-center text-xs">
              <p className="font-bold text-foreground">انتهت رسائل التجربة المجانية 🤍</p>
              <p className="mt-1 text-muted-foreground">سجّل الدخول لتكمل بدون حدود واحفظ محادثاتك.</p>
              <button onClick={() => navigate({ to: "/auth" })} className="mt-3 rounded-full bg-primary px-5 py-2 text-xs font-bold text-primary-foreground">
                تسجيل الدخول
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 overflow-hidden border-t border-border bg-card/90 p-3 backdrop-blur">
        <div className="relative mx-auto flex max-w-2xl items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            rows={1}
            placeholder={limitReached ? "انتهت التجربة، سجّل الدخول للمتابعة" : "جرّب المساعد الآن..."}
            disabled={sending || limitReached}
            className="flex-1 resize-none rounded-3xl border border-gold/50 bg-card px-4 py-3 text-sm outline-none focus:border-primary disabled:opacity-50"
            style={{ maxHeight: 160 }}
          />
          <button
            onClick={send}
            disabled={sending || !input.trim() || limitReached}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_10px_22px_-12px_rgba(14,59,46,.8)] disabled:opacity-100 disabled:brightness-95"
            aria-label="إرسال"
          >
            {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}

function ChatShell({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Load threads
  const loadThreads = useCallback(async () => {
    const { data } = await supabase
      .from("chat_threads").select("id,title,updated_at")
      .order("updated_at", { ascending: false });
    setThreads((data as Thread[]) || []);
  }, []);

  useEffect(() => { loadThreads(); }, [loadThreads]);

  // Load messages when active thread changes
  useEffect(() => {
    if (!activeId) { setMessages([]); return; }
    (async () => {
      const { data } = await supabase
        .from("chat_messages").select("id,role,content")
        .eq("thread_id", activeId).order("created_at", { ascending: true });
      setMessages((data as Message[]) || []);
    })();
  }, [activeId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  useEffect(() => { inputRef.current?.focus(); }, [activeId]);

  async function send() {
    const text = input.trim();
    if (!text || sending) return;
    setError(null);
    setSending(true);
    setInput("");

    const optimisticUser: Message = { id: `tmp-${Date.now()}`, role: "user", content: text };
    setMessages((m) => [...m, optimisticUser]);

    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      if (!token) throw new Error("انتهت الجلسة، سجّل الدخول من جديد");

      const res = await fetch(apiUrl("/api/chat"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ threadId: activeId, message: text }),
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        if (j.error === "credits") throw new Error("انتهى الرصيد المجاني للمساعد. تواصل مع مسؤول التطبيق لتفعيل الرصيد.");
        if (j.error === "rate") throw new Error("عدد كبير من الطلبات. جرّب بعد قليل.");
        throw new Error("تعذّر الاتصال بالمساعد");
      }
      const { threadId, reply } = (await res.json()) as { threadId: string; reply: string };

      if (!activeId) {
        setActiveId(threadId);
        await loadThreads();
      } else {
        loadThreads();
      }
      setMessages((m) => [
        ...m,
        { id: `a-${Date.now()}`, role: "assistant", content: reply },
      ]);
    } catch (e: any) {
      setError(e?.message || "خطأ");
      // rollback optimistic
      setMessages((m) => m.filter((x) => x.id !== optimisticUser.id));
      setInput(text);
    } finally {
      setSending(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }

  function newChat() {
    setActiveId(null);
    setMessages([]);
    setSidebarOpen(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  async function deleteThread(id: string) {
    if (!confirm("حذف هذه المحادثة نهائياً؟")) return;
    await supabase.from("chat_threads").delete().eq("id", id);
    if (activeId === id) newChat();
    loadThreads();
  }

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  }

  return (
    <div className="relative isolate flex min-h-screen bg-background text-foreground" dir="rtl">
      <BotanicalBackdrop />
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 right-0 z-40 w-72 transform border-l border-border bg-card p-4 transition-transform md:static md:translate-x-0 ${sidebarOpen ? "translate-x-0" : "translate-x-full md:translate-x-0"}`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold">محادثاتي</h2>
          <button onClick={() => setSidebarOpen(false)} className="text-xs text-muted-foreground md:hidden">إغلاق</button>
        </div>
        <button
          onClick={newChat}
          className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2 text-xs font-bold text-primary-foreground"
        >
          <Plus className="h-4 w-4" /> محادثة جديدة
        </button>
        <div className="space-y-1 overflow-y-auto" style={{ maxHeight: "calc(100vh - 220px)" }}>
          {threads.length === 0 && (
            <p className="py-6 text-center text-xs text-muted-foreground">لا توجد محادثات بعد</p>
          )}
          {threads.map((t) => (
            <div key={t.id} className={`group flex items-center gap-1 rounded-lg px-2 py-2 text-xs transition ${activeId === t.id ? "bg-primary/10 text-primary" : "hover:bg-muted"}`}>
              <button
                onClick={() => { setActiveId(t.id); setSidebarOpen(false); }}
                className="flex-1 truncate text-right"
              >{t.title}</button>
              <button
                onClick={() => deleteThread(t.id)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-destructive hover:bg-destructive/10"
                aria-label="حذف المحادثة"
                title="حذف المحادثة"
              ><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          ))}
        </div>
        <button
          onClick={signOut}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-border py-2 text-xs text-muted-foreground hover:bg-muted"
        >
          <LogOut className="h-3.5 w-3.5" /> تسجيل الخروج
        </button>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main */}
      <div className="flex min-h-screen flex-1 flex-col">
        {/* Header */}
        <AssistantTopBar subtitle="دعم يومي وتنظيم للعبادات" onMenu={() => setSidebarOpen(true)} />

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6" style={{ paddingBottom: "8rem" }}>
          <div className="mx-auto max-w-2xl space-y-4">
            {messages.length === 0 && (
              <>
                <AssistantBubble content={WELCOME} />
                <QuickPrompts onPick={(p) => setInput(p)} />
              </>
            )}
            {messages.map((m) => (
              m.role === "user"
                ? <UserBubble key={m.id} content={m.content} />
                : <AssistantBubble key={m.id} content={m.content} />
            ))}
            {sending && (
              <div className="flex items-center gap-2 px-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{ASSISTANT_NAME} يفكّر...</span>
              </div>
            )}
            {error && (
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">{error}</div>
            )}
          </div>
        </div>

        {/* Composer */}
        <div className="fixed bottom-0 left-0 right-0 overflow-hidden border-t border-border bg-card/90 p-3 backdrop-blur md:right-72">
          <div className="relative mx-auto flex max-w-2xl items-end gap-2">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
              }}
              rows={1}
              placeholder="اكتب سؤالك أو اطلب دعاءً..."
              disabled={sending}
              className="flex-1 resize-none rounded-3xl border border-gold/50 bg-card px-4 py-3 text-sm outline-none focus:border-primary disabled:opacity-50"
              style={{ maxHeight: 160 }}
            />
            <button
              onClick={send}
              disabled={sending || !input.trim()}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"
              aria-label="إرسال"
            >
              {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function UserBubble({ content }: { content: string }) {
  return (
    <div className="flex justify-start">
      <div className="max-w-[85%] whitespace-pre-wrap rounded-3xl rounded-tr-md bg-primary px-4 py-2.5 text-sm text-primary-foreground">
        {content}
      </div>
    </div>
  );
}

function AssistantBubble({ content }: { content: string }) {
  return (
    <div className="flex items-start gap-2">
      <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10">
        <img src={bayanIcon} alt="بيان" className="h-7 w-7 rounded-full object-cover" />
      </div>
      <div className="max-w-[85%] whitespace-pre-wrap rounded-3xl rounded-tl-md bg-muted px-4 py-2.5 text-sm leading-7 text-foreground">
        {content}
      </div>
    </div>
  );
}

function QuickPrompts({ onPick }: { onPick: (p: string) => void }) {
  const prompts = [
    "أشعر بقلق، اقترح لي خطوات تهدئة بسيطة",
    "ساعدني أنظّم ورداً قرآنياً يومياً يناسب جدولي",
    "أحتاج دفعة معنوية لإنهاء يومي",
    "ساعدني أبني عادة أذكار مستمرة",
  ];
  return (
    <div className="flex flex-wrap gap-2 pt-2">
      {prompts.map((p) => (
        <button
          key={p} onClick={() => onPick(p)}
          className="rounded-full border border-border bg-card px-3 py-1.5 text-xs text-foreground/80 hover:border-primary hover:text-primary"
        >{p}</button>
      ))}
      <div className="w-full text-[10px] text-muted-foreground">أو اكتب سؤالك بحرية</div>
    </div>
  );
}