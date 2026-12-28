import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";

export const Route = createFileRoute("/api/public/broadcast")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const auth = request.headers.get("authorization") || "";
          const token = auth.replace(/^Bearer\s+/i, "").trim();
          if (!token) return Response.json({ error: "Unauthorized" }, { status: 401 });

          const url = process.env.SUPABASE_URL!;
          const anon = process.env.SUPABASE_PUBLISHABLE_KEY!;
          const supa = createClient(url, anon, {
            global: { headers: { Authorization: `Bearer ${token}` } },
            auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
          });

          const { data: userData, error: uErr } = await supa.auth.getUser(token);
          if (uErr || !userData?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });

          const { data: isAdmin } = await supa.rpc("has_role", { _user_id: userData.user.id, _role: "admin" });
          if (!isAdmin) return Response.json({ error: "Forbidden" }, { status: 403 });

          const { title, body } = (await request.json()) as { title: string; body: string };
          if (!title || !body) return Response.json({ error: "Missing title or body" }, { status: 400 });

          // نستخدم service role للوصول لجميع الاشتراكات
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: subs } = await supabaseAdmin.from("push_subscriptions").select("endpoint, p256dh, auth");

          const subject = process.env.VAPID_SUBJECT || "mailto:noreply@example.com";
          const publicKey = "BHpLxoSIXtrZD7UiJpFXiZsWOsVz_BraPVcUi8bKA5wGvNouLkLkfWuLo5VogfeSdliW_c49pR3mhd81NbfVrp4";
          const privateKey = process.env.VAPID_PRIVATE_KEY!;
          webpush.setVapidDetails(subject, publicKey, privateKey);

          let sent = 0;
          const payload = JSON.stringify({ title, body, icon: "/icon-192.png", tag: "broadcast-" + Date.now() });
          await Promise.all((subs || []).map(async (s: any) => {
            try {
              await webpush.sendNotification(
                { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
                payload,
              );
              sent++;
            } catch {}
          }));

          await supabaseAdmin.from("broadcasts").insert({ title, body, sent_by: userData.user.id });

          return Response.json({ ok: true, sent, total: subs?.length ?? 0 });
        } catch (e: any) {
          return Response.json({ error: e?.message || "Server error" }, { status: 500 });
        }
      },
    },
  },
});