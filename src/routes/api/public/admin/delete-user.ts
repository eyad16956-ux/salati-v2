import { createFileRoute } from "@tanstack/react-router";
import { requireAdmin } from "@/lib/admin-auth.server";

export const Route = createFileRoute("/api/public/admin/delete-user")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          // التحقق: توكن المستخدم + دور admin من قاعدة البيانات فقط.
          // مفيش مفتاح مشترك ولا قيمة افتراضية — لو مفيش توكن أو الحساب مش أدمن: رفض.
          const admin = await requireAdmin(request);
          if (!admin.ok) return Response.json({ error: admin.error }, { status: admin.status });

          const { userId } = (await request.json()) as { userId?: string };
          if (!userId) return Response.json({ error: "Missing userId" }, { status: 400 });
          if (userId === admin.userId) return Response.json({ error: "Cannot delete yourself" }, { status: 400 });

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
