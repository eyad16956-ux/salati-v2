import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

export const Route = createFileRoute("/api/public/admin/suggestions")({
  server: {
    handlers: {
      // List all suggestions (admin only)
      GET: async ({ request }) => {
        if (!(await authorize(request))) return Response.json({ error: "Unauthorized" }, { status: 401 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin
          .from("suggestions")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200);
        if (error) return Response.json({ error: error.message }, { status: 500 });
        return Response.json({ items: data });
      },

      // Approve / decline a suggestion
      PATCH: async ({ request }) => {
        if (!(await authorize(request))) return Response.json({ error: "Unauthorized" }, { status: 401 });
        const { id, status } = (await request.json()) as { id?: string; status?: string };
        if (!id || !["approved", "declined", "pending"].includes(status || "")) {
          return Response.json({ error: "Invalid input" }, { status: 400 });
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin
          .from("suggestions")
          .update({ status, reviewed_at: new Date().toISOString() })
          .eq("id", id);
        if (error) return Response.json({ error: error.message }, { status: 500 });
        return Response.json({ ok: true });
      },

      // Delete a suggestion
      DELETE: async ({ request }) => {
        if (!(await authorize(request))) return Response.json({ error: "Unauthorized" }, { status: 401 });
        const { id } = (await request.json()) as { id?: string };
        if (!id) return Response.json({ error: "Missing id" }, { status: 400 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin.from("suggestions").delete().eq("id", id);
        if (error) return Response.json({ error: error.message }, { status: 500 });
        return Response.json({ ok: true });
      },
    },
  },
});

async function authorize(request: Request): Promise<boolean> {
  // Admin-panel shared key, or a Supabase session with the DB admin role.
  const ADMIN_PANEL_KEY = process.env.ADMIN_PANEL_KEY || "Eyad@Salah#admin";
  const adminKey = request.headers.get("x-admin-key") || "";
  if (adminKey === ADMIN_PANEL_KEY) return true;

  const auth = request.headers.get("authorization") || "";
  const token = auth.replace(/^Bearer\s+/i, "").trim();
  if (!token) return false;
  const supa = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
  });
  const { data: userData, error } = await supa.auth.getUser(token);
  if (error || !userData?.user) return false;
  const { data: isAdmin } = await supa.rpc("has_role", { _user_id: userData.user.id, _role: "admin" });
  return !!isAdmin;
}
