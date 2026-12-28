import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export const Route = createFileRoute("/api/public/push/subscribe")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: cors }),
      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as {
            subscription: { endpoint: string; keys: { p256dh: string; auth: string } };
            latitude: number;
            longitude: number;
            timezone?: string;
            calc_method?: number;
            reminder_minutes?: number;
            athan_enabled?: boolean;
            language?: string;
          };
          if (!body?.subscription?.endpoint || !body.subscription.keys?.p256dh || !body.subscription.keys?.auth) {
            return new Response(JSON.stringify({ error: "invalid subscription" }), {
              status: 400, headers: { "Content-Type": "application/json", ...cors },
            });
          }
          if (typeof body.latitude !== "number" || typeof body.longitude !== "number") {
            return new Response(JSON.stringify({ error: "missing location" }), {
              status: 400, headers: { "Content-Type": "application/json", ...cors },
            });
          }
          const supabase = createClient(
            process.env.SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!,
            { auth: { persistSession: false, autoRefreshToken: false } }
          );
          const row = {
            endpoint: body.subscription.endpoint,
            p256dh: body.subscription.keys.p256dh,
            auth: body.subscription.keys.auth,
            latitude: body.latitude,
            longitude: body.longitude,
            timezone: body.timezone || "UTC",
            calc_method: body.calc_method ?? 5,
            reminder_minutes: Math.max(0, Math.min(60, body.reminder_minutes ?? 0)),
            athan_enabled: body.athan_enabled ?? true,
            language: body.language === "en" ? "en" : "ar",
            updated_at: new Date().toISOString(),
          };
          const { error } = await supabase
            .from("push_subscriptions")
            .upsert(row, { onConflict: "endpoint" });
          if (error) {
            console.error("subscribe upsert error", error);
            return new Response(JSON.stringify({ error: error.message }), {
              status: 500, headers: { "Content-Type": "application/json", ...cors },
            });
          }
          return new Response(JSON.stringify({ ok: true }), {
            status: 200, headers: { "Content-Type": "application/json", ...cors },
          });
        } catch (e: any) {
          console.error("subscribe error", e);
          return new Response(JSON.stringify({ error: e?.message || "error" }), {
            status: 500, headers: { "Content-Type": "application/json", ...cors },
          });
        }
      },
      DELETE: async ({ request }) => {
        try {
          const body = (await request.json()) as { endpoint: string };
          if (!body?.endpoint) {
            return new Response(JSON.stringify({ error: "missing endpoint" }), {
              status: 400, headers: { "Content-Type": "application/json", ...cors },
            });
          }
          const supabase = createClient(
            process.env.SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!,
            { auth: { persistSession: false, autoRefreshToken: false } }
          );
          await supabase.from("push_subscriptions").delete().eq("endpoint", body.endpoint);
          return new Response(JSON.stringify({ ok: true }), {
            status: 200, headers: { "Content-Type": "application/json", ...cors },
          });
        } catch (e: any) {
          return new Response(JSON.stringify({ error: e?.message || "error" }), {
            status: 500, headers: { "Content-Type": "application/json", ...cors },
          });
        }
      },
    },
  },
});