import { createFileRoute } from "@tanstack/react-router";
import { requireAdmin } from "@/lib/admin-auth.server";

export const Route = createFileRoute("/api/public/admin/suggestions")({
  server: {
    handlers: {
      // List all suggestions (admin only)
      GET: async ({ request }) => {
        const admin = await requireAdmin(request);
        if (!admin.ok) return Response.json({ error: admin.error }, { status: admin.status });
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
        const admin = await requireAdmin(request);
        if (!admin.ok) return Response.json({ error: admin.error }, { status: admin.status });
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
        const admin = await requireAdmin(request);
        if (!admin.ok) return Response.json({ error: admin.error }, { status: admin.status });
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
