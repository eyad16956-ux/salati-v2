import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { ASSISTANT_SYSTEM_PROMPT } from "@/lib/assistant-config";

type Msg = { role: "user" | "assistant"; content: string };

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
          const reply = aiJson?.choices?.[0]?.message?.content?.trim() || "عذراً، لم أتمكن من توليد رد.";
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
        const reply = aiJson?.choices?.[0]?.message?.content?.trim() || "عذراً، لم أتمكن من توليد رد.";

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