// تحقق أدمن موحّد لمسارات السيرفر: توكن المستخدم + دور admin من قاعدة البيانات.
// لا يقبل أي مفتاح مشترك جاي من المتصفح، ويرفض (fail closed) لو الإعدادات ناقصة.
import { createClient } from "@supabase/supabase-js";

export type AdminCheck = { ok: true; userId: string } | { ok: false; status: number; error: string };

export async function requireAdmin(request: Request): Promise<AdminCheck> {
  const url = process.env.SUPABASE_URL;
  const anon = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !anon) return { ok: false, status: 500, error: "Server misconfigured" };

  const auth = request.headers.get("authorization") || "";
  const token = auth.replace(/^Bearer\s+/i, "").trim();
  if (!token) return { ok: false, status: 401, error: "Unauthorized" };

  const supabase = createClient(url, anon, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
  });

  const { data: userData, error: userErr } = await supabase.auth.getUser(token);
  if (userErr || !userData?.user) return { ok: false, status: 401, error: "Unauthorized" };

  const { data: isAdmin, error: roleErr } = await supabase.rpc("has_role", {
    _user_id: userData.user.id,
    _role: "admin",
  });
  if (roleErr) return { ok: false, status: 500, error: "Role check failed" };
  if (!isAdmin) return { ok: false, status: 403, error: "Forbidden" };

  return { ok: true, userId: userData.user.id };
}
