import { corsHeaders, json } from "./http.js";
import { handleChat } from "./chat.js";
import {
  handleCheckinTest,
  handleLogPrayer,
  handleLogState,
  handleLogStateGet,
  handleSettings,
  handleSubscribe,
  handleTest,
  handleUnsubscribe,
  handleVapidKey,
} from "./push.js";
import { runCron } from "./cron.js";
import { getVapid } from "./vapid-store.js";
import { countSubs } from "./subs.js";
import {
  handleSuggestionHook,
  handleSuggestionSubmit,
  handleSuggestionStatus,
  handleSuggestionEdit,
  handleSuggestionDelete,
} from "./suggestions.js";

const clean = (p) => p.replace(/\/+$/, "") || "/";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request.headers.get("Origin") || "", env);
    const path = clean(url.pathname);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    try {
      if (path === "/api/chat" && request.method === "POST") {
        return await handleChat(request, env, cors);
      }

      if (path === "/api/public/push/vapid" && request.method === "GET") {
        return await handleVapidKey(env, cors);
      }

      if (path === "/api/public/push/subscribe") {
        if (request.method === "POST") return await handleSubscribe(request, env, cors);
        if (request.method === "DELETE") return await handleUnsubscribe(request, env, cors);
      }

      if (path === "/api/public/push/log-state") {
        if (request.method === "POST") return await handleLogState(request, env, cors);
        if (request.method === "GET") return await handleLogStateGet(request, env, cors);
      }

      if (path === "/api/public/push/log" && request.method === "POST") {
        return await handleLogPrayer(request, env, cors);
      }

      if (path === "/api/public/push/settings" && request.method === "POST") {
        return await handleSettings(request, env, cors);
      }

      if (path === "/api/public/push/test" && request.method === "POST") {
        return await handleTest(request, env, cors);
      }

      // اقتراح جديد من الزائر — بيدخل من هنا عشان الحد والرسائل الواضحة.
      if (path === "/api/public/suggestions" && request.method === "POST") {
        return await handleSuggestionSubmit(request, env, cors);
      }

      if (path === "/api/public/suggestions/status" && request.method === "POST") {
        return await handleSuggestionStatus(request, env, cors);
      }

      if (path === "/api/public/suggestions/update" && request.method === "POST") {
        return await handleSuggestionEdit(request, env, cors);
      }

      if (path === "/api/public/suggestions/delete" && request.method === "POST") {
        return await handleSuggestionDelete(request, env, cors);
      }

      // تنبيه إيميل بالاقتراحات الجديدة — بينده من trigger في الداتابيز، مش من المتصفح.
      if (path === "/api/public/hooks/suggestion" && request.method === "POST") {
        return await handleSuggestionHook(request, env, cors);
      }

      if (path === "/api/public/push/test-checkin" && request.method === "POST") {
        return await handleCheckinTest(request, env, cors);
      }

      if (path === "/api/health") {
        const vapid = await getVapid(env);
        // قراءة واحدة من الفهرس — من غير list() عشان ميزانية اليوم متخلصش
        const subs = await countSubs(env);
        return json(
          {
            ok: true,
            model: env.AI_MODEL || null,
            vapidPublicKey: vapid.publicKey,
            subscriptions: subs,
            time: new Date().toISOString(),
          },
          cors,
        );
      }

      return json({ error: "not_found", path }, cors, 404);
    } catch (err) {
      console.error("[worker] unhandled:", err?.stack || String(err));
      return json({ error: "server", detail: String(err?.message || err).slice(0, 200) }, cors, 500);
    }
  },

  async scheduled(controller, env, ctx) {
    ctx.waitUntil(
      runCron(env, controller.scheduledTime).then((r) => {
        if (r?.delivered) console.log("[cron] delivered", JSON.stringify(r));
      }),
    );
  },
};
