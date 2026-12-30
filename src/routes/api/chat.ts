import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { ASSISTANT_SYSTEM_PROMPT } from "@/lib/assistant-config";

type Msg = { role: "user" | "assistant"; content: string };

/* ---------- فلتر أمان على الردود ----------
 * البرومبت بيمنع تأليف أو نسبة الآيات والأحاديث، لكن الفلتر ده بيمسك الرد
 * لو الموديل خالف التعليمات: أي نسبة حديث أو آية من غير توثيق بتتحول لرد آمن.
 */
const SAFE_REPLY =
  "مش هأنقل حديثًا أو آية من غير توثيق أتأكد منه. لو محتاج النص أو تخريجه، الأفضل ترجع لمصدر متخصص زي موقع الدرر السنية أو تسأل عالمًا موثوقًا. وأنا أقدر أساعدك في تنظيم صلاتك وروتينك.";

const RELIGIOUS_CLAIM_PATTERNS: RegExp[] = [
  /قال\s*رسول\s*الله/,
  /قال\s*النبي/,
  /عن\s*النبي/,
  /رسول\s*الله\s*ﷺ/,
  /صلى\s*الله\s*عليه\s*وسلم/,
  /رواه\s/,
  /صحيح\s+(البخاري|مسلم)/,
  /سنن\s+\S+/,
  /مسند\s+\S+/,
  /حديث\s*(شريف|صحيح|قدسي)/,
  /قال\s*الله\s*تعالى/,
  /قال\s*تعالى/,
  /قوله\s*تعالى/,
  /يقول\s*الله\s*تعالى/,
  /تعالى\s*(في|فى)\s*سورة/,
  /(في|فى)\s*سورة\s+\S+/,
  /سورة\s+\S+/,
  /﴿|﴾/,
  /(الآية|آية)\s*\d+/,
  /(سورة\s+\S+\s*[،:]?\s*(الآية|آية)\s*\d)/,
];

const QUOTED_SEGMENT = /["“«]([^"”»]{12,})["”»]/g;
const ARABIC_MARKS = /[\u064B-\u0652\u0670]/g;

function quotesScripture(text: string): boolean {
  let m: RegExpExecArray | null;
  QUOTED_SEGMENT.lastIndex = 0;
  while ((m = QUOTED_SEGMENT.exec(text))) {
    const marks = m[1].match(ARABIC_MARKS);
    if (marks && marks.length >= 3) return true;
  }
  return false;
}

function sanitizeReply(text: string): string {
  if (quotesScripture(text)) {
    console.warn("[chat] reply replaced: quoted text with Arabic diacritics");
    return SAFE_REPLY;
  }
  for (const pattern of RELIGIOUS_CLAIM_PATTERNS) {
    if (pattern.test(text)) {
      console.warn("[chat] reply replaced by religious-claim filter:", pattern.source);
      return SAFE_REPLY;
    }
  }
  return text;
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: { threadId?: string; message?: string; trial?: boolean; history?: Msg[] };
        try { body = await request.json(); } catch { return new Response("Bad JSON", { status: 400 }); }
        const message = (body.message || "").trim();
        if (!message || message.length > 4000) return new Response("Invalid message", { status: 400 });

        const authHeader = request.headers.get("authorization") || "";
        const token = authHeader.replace(/^Bearer\s+/i, "").trim();
        const isTrial = !token || body.trial === true;

        // ============ TRIAL MODE (no auth, no persistence) ============
        if (isTrial) {
          const trialHistory: Msg[] = Array.isArray(body.history)
            ? body.history
                .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
                .slice(-10)
            : [];
          const key = process.env.LOVABLE_API_KEY;
          if (!key) return new Response("Missing LOVABLE_API_KEY", { status: 500 });
          const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Lovable-API-Key": key },
              body: JSON.stringify({
              model: "google/gemini-3-flash-preview",
              messages: [
                { role: "system", content: ASSISTANT_SYSTEM_PROMPT },
                ...trialHistory,
                { role: "user", content: message },
              ],
            }),
          });
          if (!aiRes.ok) {
            const errText = await aiRes.text();
            const status = aiRes.status === 429 || aiRes.status === 402 ? aiRes.status : 500;
            return new Response(
              JSON.stringify({ error: aiRes.status === 402 ? "credits" : aiRes.status === 429 ? "rate" : "ai", detail: errText.slice(0, 200) }),
              { status, headers: { "Content-Type": "application/json" } }
            );
          }
          const aiJson: any = await aiRes.json();
          const rawReply = aiJson?.choices?.[0]?.message?.content?.trim() || "عذراً، لم أتمكن من توليد رد.";
          const reply = sanitizeReply(rawReply);
          return new Response(JSON.stringify({ trial: true, reply }), { headers: { "Content-Type": "application/json" } });
        }

        // ============ AUTHENTICATED MODE (persisted threads) ============
        const url = process.env.SUPABASE_URL!;
        const anon = process.env.SUPABASE_PUBLISHABLE_KEY!;
        const supa = createClient(url, anon, {
          global: { headers: { Authorization: `Bearer ${token}` } },
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data: userRes, error: userErr } = await supa.auth.getUser(token);
        if (userErr || !userRes.user) return new Response("Unauthorized", { status: 401 });
        const userId = userRes.user.id;

        // Ensure thread exists (create if missing)
        let threadId = body.threadId;
        if (!threadId) {
          const title = message.slice(0, 60);
          const { data, error } = await supa
            .from("chat_threads")
            .insert({ user_id: userId, title })
            .select("id")
            .single();
          if (error || !data) return new Response("Failed to create thread", { status: 500 });
          threadId = data.id;
        }

        // Load history
        const { data: history } = await supa
          .from("chat_messages")
          .select("role,content")
          .eq("thread_id", threadId)
          .order("created_at", { ascending: true })
          .limit(40);

        const priorMessages: Msg[] = (history || []).map((m: any) => ({ role: m.role, content: m.content }));

        // Save user message
        await supa.from("chat_messages").insert({
          thread_id: threadId, user_id: userId, role: "user", content: message,
        });

        // Call Lovable AI Gateway
        const key = process.env.LOVABLE_API_KEY;
        if (!key) return new Response("Missing LOVABLE_API_KEY", { status: 500 });

        const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Lovable-API-Key": key,
          },
          body: JSON.stringify({
            model: "google/gemini-3-flash-preview",
            messages: [
              { role: "system", content: ASSISTANT_SYSTEM_PROMPT },
              ...priorMessages,
              { role: "user", content: message },
            ],
          }),
        });

        if (!aiRes.ok) {
          const errText = await aiRes.text();
          const status = aiRes.status === 429 || aiRes.status === 402 ? aiRes.status : 500;
          return new Response(
            JSON.stringify({ error: aiRes.status === 402 ? "credits" : aiRes.status === 429 ? "rate" : "ai", detail: errText.slice(0, 300) }),
            { status, headers: { "Content-Type": "application/json" } }
          );
        }

        const aiJson: any = await aiRes.json();
        const rawReply = aiJson?.choices?.[0]?.message?.content?.trim() || "عذراً، لم أتمكن من توليد رد.";
        const reply = sanitizeReply(rawReply);

        // Save assistant message + bump thread
        await supa.from("chat_messages").insert({
          thread_id: threadId, user_id: userId, role: "assistant", content: reply,
        });
        await supa.from("chat_threads").update({ updated_at: new Date().toISOString() }).eq("id", threadId);

        return new Response(
          JSON.stringify({ threadId, reply }),
          { headers: { "Content-Type": "application/json" } }
        );
      },
    },
  },
});