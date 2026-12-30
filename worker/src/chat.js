import { createClient } from "@supabase/supabase-js";
import { ASSISTANT_SYSTEM_PROMPT } from "../../src/lib/assistant-config.ts";
import { json } from "./http.js";

/* ---------- reply safety net ----------
 * The system prompt forbids inventing or quoting scripture. This filter is the
 * backstop for when the model ignores it: any unattributed hadith/quran claim
 * is replaced with a safe reply. Same rules as src/routes/api/chat.ts.
 */
const SAFE_REPLY =
  "مش هأنقل حديثًا أو آية من غير توثيق أتأكد منه. لو محتاج النص أو تخريجه، الأفضل ترجع لمصدر متخصص زي موقع الدرر السنية أو تسأل عالمًا موثوقًا. وأنا أقدر أساعدك في تنظيم صلاتك وروتينك.";

const RELIGIOUS_CLAIM_PATTERNS = [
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

// نص قرآني بين علامتي تنصيص: أي مقطع مقتبس فيه حركات تشكيل عربية.
const QUOTED_SEGMENT = /["“«]([^"”»]{12,})["”»]/g;
const ARABIC_MARKS = /[\u064B-\u0652\u0670]/g;

function quotesScripture(text) {
  let m;
  QUOTED_SEGMENT.lastIndex = 0;
  while ((m = QUOTED_SEGMENT.exec(text))) {
    const marks = m[1].match(ARABIC_MARKS);
    if (marks && marks.length >= 3) return true;
  }
  return false;
}

function sanitizeReply(text) {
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

/* ---------- light per-IP throttle (per isolate, best effort) ---------- */
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 30;
const hits = new Map();

function throttled(ip) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const rec = hits.get(ip);
  if (!rec || now - rec.start > WINDOW_MS) {
    hits.set(ip, { start: now, count: 1 });
    return false;
  }
  rec.count += 1;
  return rec.count > MAX_PER_WINDOW;
}

function cleanHistory(input) {
  if (!Array.isArray(input)) return [];
  return input
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-10)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
}

async function runModel(env, messages) {
  const model = env.AI_MODEL || "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
  const maxTokens = Number(env.AI_MAX_TOKENS || 600);
  let result;
  try {
    result = await env.AI.run(model, {
      messages: [{ role: "system", content: ASSISTANT_SYSTEM_PROMPT }, ...messages],
      max_tokens: maxTokens,
      temperature: 0.6,
    });
  } catch (err) {
    const text = String(err?.message || err);
    console.error("[chat] AI error:", text.slice(0, 300));
    if (/quota|neuron|rate limit|429|capacity|out of/i.test(text)) {
      const e = new Error("rate");
      e.kind = "rate";
      throw e;
    }
    const e = new Error("ai");
    e.kind = "ai";
    throw e;
  }
  const text = (result?.response || result?.result?.response || "").trim();
  return text || "عذراً، لم أتمكن من توليد رد.";
}

// Small models occasionally drop a word from another alphabet into Arabic
// (a stray Russian "давайте" showed up in testing). One retry fixes it.
const FOREIGN_SCRIPT = /[\u0400-\u04FF\u4E00-\u9FFF\u3040-\u30FF]/;

async function runModelClean(env, messages) {
  const first = await runModel(env, messages);
  if (!FOREIGN_SCRIPT.test(first)) return first;
  console.warn("[chat] foreign script in reply, retrying once");
  try {
    const second = await runModel(env, messages);
    return FOREIGN_SCRIPT.test(second) ? first : second;
  } catch {
    return first;
  }
}

function aiErrorResponse(err, cors) {
  const kind = err?.kind === "rate" ? "rate" : "ai";
  return json({ error: kind, detail: String(err?.message || err).slice(0, 200) }, cors, kind === "rate" ? 429 : 500);
}

export async function handleChat(request, env, cors) {
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  if (throttled(ip)) return json({ error: "rate" }, cors, 429);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, cors, 400);
  }

  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 4000) return json({ error: "invalid_message" }, cors, 400);

  const history = cleanHistory(body?.history);
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const supaReady = Boolean(env.SUPABASE_URL && env.SUPABASE_PUBLISHABLE_KEY);

  // ---------- no session: stateless trial reply ----------
  if (!token || !supaReady) {
    try {
      const reply = await runModelClean(env, [...history, { role: "user", content: message }]);
      return json({ trial: true, reply: sanitizeReply(reply) }, cors);
    } catch (err) {
      return aiErrorResponse(err, cors);
    }
  }

  // ---------- signed in: persist the thread, as the old /api/chat did ----------
  const supa = createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userRes, error: userErr } = await supa.auth.getUser(token);
  if (userErr || !userRes?.user) return json({ error: "unauthorized" }, cors, 401);
  const userId = userRes.user.id;

  let threadId = typeof body?.threadId === "string" ? body.threadId : undefined;
  if (!threadId) {
    const { data, error } = await supa
      .from("chat_threads")
      .insert({ user_id: userId, title: message.slice(0, 60) })
      .select("id")
      .single();
    if (error || !data) {
      console.error("[chat] thread create failed:", error?.message);
      // Still answer — losing history is better than a dead chat.
      try {
        const reply = await runModelClean(env, [...history, { role: "user", content: message }]);
        return json({ reply: sanitizeReply(reply) }, cors);
      } catch (err) {
        return aiErrorResponse(err, cors);
      }
    }
    threadId = data.id;
  }

  const { data: stored } = await supa
    .from("chat_messages")
    .select("role,content")
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true })
    .limit(40);

  const prior = Array.isArray(stored)
    ? stored
        .filter((m) => m && typeof m.content === "string")
        .map((m) => ({ role: m.role, content: m.content }))
    : [];

  await supa.from("chat_messages").insert({ thread_id: threadId, user_id: userId, role: "user", content: message });

  let reply;
  try {
    reply = sanitizeReply(await runModelClean(env, [...prior, { role: "user", content: message }]));
  } catch (err) {
    return aiErrorResponse(err, cors);
  }

  await supa.from("chat_messages").insert({ thread_id: threadId, user_id: userId, role: "assistant", content: reply });
  await supa.from("chat_threads").update({ updated_at: new Date().toISOString() }).eq("id", threadId);

  return json({ threadId, reply }, cors);
}
