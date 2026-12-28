import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

export const Route = createFileRoute("/api/public/admin/delete-user")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          // Auth: accept either the admin-panel shared key, or a DB admin role.
          const ADMIN_PANEL_KEY = process.env.ADMIN_PANEL_KEY || "Eyad@Salah#admin";
          const adminKey = request.headers.get("x-admin-key") || "";
          let authorized = adminKey === ADMIN_PANEL_KEY;
          let callerId: string | null = null;

          if (!authorized) {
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
            callerId = userData.user.id;
            const { data: isAdmin } = await supa.rpc("has_role", { _user_id: callerId, _role: "admin" });
            if (!isAdmin) return Response.json({ error: "Forbidden" }, { status: 403 });
            authorized = true;
          }

          const { userId } = (await request.json()) as { userId: string };
          if (!userId) return Response.json({ error: "Missing userId" }, { status: 400 });
          if (callerId && userId === callerId) return Response.json({ error: "Cannot delete yourself" }, { status: 400 });

          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { error: delErr } = await supabaseAdmin.auth.admin.deleteUser(userId);
          if (delErr) return Response.json({ error: delErr.message }, { status: 500 });

          return Response.json({ ok: true });
        } catch (e: any) {
          return Response.json({ error: e?.message || "Server error" }, { status: 500 });
        }
      },
    },
  },
});
