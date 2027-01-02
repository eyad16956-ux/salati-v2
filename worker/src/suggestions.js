import { json } from "./http.js";

const RESEND_URL = "https://api.resend.com/emails";

const esc = (v) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function cairo(iso) {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return String(iso || "");
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      dateStyle: "full",
      timeStyle: "short",
      timeZone: "Africa/Cairo",
    }).format(d);
  } catch {
    return d.toISOString();
  }
}

/**
 * تنبيه بالإيميل لما اقتراح جديد يتكتب في جدول suggestions.
 * بينده من trigger في قاعدة البيانات (pg_net) ومش من المتصفح،
 * فمفيش أي حاجة ظاهرة على الموقع بتخص الأدمن.
 * لازم السر المشترك في الهيدر يطابق اللي في الـvault.
 */
export async function handleSuggestionHook(request, env, cors) {
  const secret = String(env.SUGGESTION_HOOK_SECRET || "");
  const given = request.headers.get("x-salati-hook") || "";
  if (!secret || given !== secret) {
    return json({ error: "unauthorized" }, cors, 401);
  }

  const to = String(env.SUGGESTION_NOTIFY_TO || "").trim();
  const apiKey = String(env.RESEND_API_KEY || "");
  if (!to || !apiKey) {
    console.error("[suggestions] not configured: SUGGESTION_NOTIFY_TO / RESEND_API_KEY");
    return json({ error: "not_configured" }, cors, 500);
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "bad_json" }, cors, 400);
  }

  const rec = payload?.record || payload || {};
  const title = String(rec.title || "").trim();
  const body = String(rec.body || "").trim();
  if (!title && !body) return json({ error: "empty" }, cors, 400);

  // نوع الرسالة: اقتراح (الافتراضي) أو رسالة دعم — بييجي من عمود kind في الجدول.
  const kind = String(rec.kind || "").toLowerCase() === "support" ? "support" : "suggestion";
  const isSupport = kind === "support";
  const typeLabel = isSupport ? "رسالة دعم" : "اقتراح";

  const built = buildSuggestionEmail(rec);
  const subject = built.subject;
  const text = built.text;
  const html = built.html;

  const send = () =>
    fetch(RESEND_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: String(env.SUGGESTION_FROM || "Salati <onboarding@resend.dev>"),
        to: [to],
        subject,
        text,
        html,
      }),
    });

  let res = await send();
  if (res.status >= 500) res = await send();

  let detail = "";
  try {
    detail = JSON.stringify(await res.json()).slice(0, 300);
  } catch {}

  if (!res.ok) {
    console.error("[suggestions] resend failed", JSON.stringify({ kind, subject, status: res.status }), detail);
    return json({ ok: false, status: res.status }, cors, 502);
  }

  console.log(
    "[suggestions] notified",
    JSON.stringify({ id, kind, subject, status: res.status }),
  );
  return json({ ok: true, status: res.status }, cors);
}

const MSG = {
  ar: {
    ok: "وصلنا اقتراحك، شكراً لك ❤️",
    empty: "اكتب اقتراحك كامل قبل الإرسال (٨ حروف على الأقل).",
    tooLong: "الاقتراح طويل أوي — خليه أقصر شوية.",
    rateLimited: "بعته اقتراح قريب، استنى شوية وجرّب تاني.",
    server: "مقدرناش نبعت الاقتراح دلوقتي، جرّب تاني بعد شوية.",
    badToken: "مش قادرين نتحقق من الاقتراح ده. جرّب من نفس المتصفح اللي بعتّ منه.",
    expired: "الـ15 دقيقة خلصوا — مبقاش ينفع تعدّل أو تمسح الاقتراح.",
    notFound: "الاقتراح مش موجود (يمكن اتمسح).",
    updated: "تم تعديل الاقتراح ✅",
    deleted: "تم مسح الاقتراح ✅",
  },
};

/**
 * استقبال اقتراح من الزائر (من غير حساب) — الـRLS بيقفل الجدول على الزوار،
 * فالإدخال بيمر من دالة submit_suggestion المحدودة، والحد اليومي على مستوى الـIP هنا.
 */
export async function handleSuggestionSubmit(request, env, cors) {
  const lang = "ar";
  const fail = (status, error) =>
    json({ ok: false, error, message: MSG[lang][error] || MSG[lang].server }, cors, status);

  let payload;
  try {
    payload = await request.json();
  } catch {
    return fail(400, "empty");
  }

  const title = String(payload?.title || "").trim().slice(0, 200);
  const body = String(payload?.body || "").trim();
  const name = String(payload?.name || "").trim().slice(0, 80);
  const token = String(payload?.token || "").trim();

  if (token.length < 16) return fail(400, "badToken");
  if (body.length < 8) return fail(400, "empty");
  if (body.length > 4000) return fail(400, "tooLong");

  const ip =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for") ||
    "unknown";

  // بصمة مختصرة لعنوان الزائر (مش بنخزّن الـIP نفسه)، والعدّ نفسه في الداتابيز
  // لأن KV بيقرا بقيمة قديمة، والحد لازم يبقى دقيق.
  let ipHash = "";
  try {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`salati:${ip}`));
    ipHash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    ipHash = "";
  }

  const auth = request.headers.get("authorization") || "";
  const bearer = auth.replace(/^Bearer\s+/i, "").trim();
  const key = env.SUPABASE_PUBLISHABLE_KEY;
  if (!env.SUPABASE_URL || !key) return fail(500, "server");

  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/submit_suggestion`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${bearer || key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p_title: title, p_body: body, p_username: name || null, p_ip: ipHash || null, p_token: token }),
  });

  let data = null;
  try {
    data = await res.json();
  } catch {}

  if (!res.ok) {
    const detail = String(data?.message || "");
    console.error("[suggestions] rpc failed", res.status, detail.slice(0, 120));
    if (detail.includes("rate_limited")) return fail(429, "rateLimited");
    if (detail.includes("too_long")) return fail(400, "tooLong");
    if (detail.includes("empty_body")) return fail(400, "empty");
    return fail(502, "server");
  }

  const row = data && typeof data === "object" ? data : {};
  console.log("[suggestions] received", JSON.stringify({ id: row.id || null, anon: !auth, len: body.length }));
  return json(
    { ok: true, id: row.id || null, expires_at: row.expires_at || null, message: MSG[lang].ok },
    cors,
  );
}

/**
 * بيبني موضوع ونص وHTML الإيميل من صف الاقتراح.
 * النص الكامل بيدخل زي ما هو، والـHTML بيلفّ السطور الطويلة بدل ما يقطعها.
 */
export function buildSuggestionEmail(rec) {
  const kind = String(rec.kind || "").toLowerCase() === "support" ? "support" : "suggestion";
  const isSupport = kind === "support";
  const typeLabel = isSupport ? "رسالة دعم" : "اقتراح";

  const title = String(rec.title || "").trim();
  const body = String(rec.body || "").trim();
  const name = String(rec.username || "").trim();
  const accountEmail = String(rec.account_email || "").trim();
  const who = accountEmail
    ? `${name || "بدون اسم"} (مسجل — ${accountEmail})`
    : name
      ? `${name} (زائر — من غير حساب)`
      : "زائر (من غير حساب)";

  const when = cairo(rec.created_at);
  const id = String(rec.id || "");

  const subject = isSupport
    ? "رسالة دعم على صلاتك"
    : `اقتراح جديد على صلاتك: ${title || "(بدون عنوان)"}`;

  const text = [
    isSupport ? "وصلت رسالة دعم جديدة لتطبيق صلاتك." : "وصل اقتراح جديد لتطبيق صلاتك.",
    "",
    `النوع: ${typeLabel}`,
    isSupport ? "" : `العنوان: ${title || "(بدون عنوان)"}`,
    `من: ${who}`,
    `الوقت: ${when}`,
    id ? `المعرّف: ${id}` : "",
    "",
    isSupport ? "الرسالة كاملة:" : "النص كامل:",
    body || "(فاضي)",
  ]
    .filter((l) => l !== "")
    .join("\n");

  const rows = [
    ["النوع", typeLabel],
    isSupport ? null : ["العنوان", title || "(بدون عنوان)"],
    ["من", who],
    ["الوقت", when],
    id ? ["المعرّف", id] : null,
  ].filter(Boolean);

  const html = `<!doctype html><html dir="rtl" lang="ar"><body style="margin:0;background:#f6f4ee;padding:24px;font-family:system-ui,'Segoe UI',Tahoma,sans-serif">
  <div style="max-width:600px;margin:0 auto;background:#fffdf7;border:1px solid #e6e1d5;border-radius:18px;padding:22px">
    <h2 style="margin:0 0 14px;font-size:19px;color:#1f4d3a">${esc(isSupport ? "رسالة دعم على صلاتك" : "اقتراح جديد على صلاتك")}</h2>
    <table style="width:100%;border-collapse:collapse;margin:0 0 16px;font-size:13.5px;color:#3a3730">
      ${rows
        .map(
          ([k, v]) =>
            `<tr><td style="padding:5px 0;color:#7a7466;white-space:nowrap;vertical-align:top">${esc(k)}:</td><td style="padding:5px 0 5px 8px;word-break:break-word;overflow-wrap:anywhere">${esc(v)}</td></tr>`,
        )
        .join("")}
    </table>
    <div style="border-top:1px solid #eee8da;padding-top:14px">
      <p style="margin:0 0 8px;font-size:13px;color:#7a7466">${isSupport ? "الرسالة كاملة" : "النص كامل"}</p>
      <div style="font-size:14.5px;line-height:1.95;color:#222;white-space:pre-wrap;word-break:break-word;overflow-wrap:anywhere">${esc(body || "(فاضي)")}</div>
    </div>
  </div>
</body></html>`;

  return { subject, text, html, kind, isSupport, who };
}


function rpcError(res, data) {
  const detail = String(data?.message || "");
  if (detail.includes("expired")) return [410, "expired"];
  if (detail.includes("not_found")) return [404, "notFound"];
  if (detail.includes("forbidden") || detail.includes("bad_token")) return [403, "badToken"];
  if (detail.includes("empty_body")) return [400, "empty"];
  if (detail.includes("too_long")) return [400, "tooLong"];
  return [502, "server"];
}

async function callRpc(env, fn, args, bearer) {
  const key = env.SUPABASE_PUBLISHABLE_KEY;
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${bearer || key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {}
  return { res, data };
}

/** حالة اقتراح صاحبه — بترجع النص والوقت الباقي لو المفتاح صح. */
export async function handleSuggestionStatus(request, env, cors) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ ok: false, error: "badToken", message: MSG.ar.badToken }, cors, 400);
  }
  const id = String(payload?.id || "").trim();
  const token = String(payload?.token || "").trim();
  if (!id || token.length < 16) {
    return json({ ok: false, error: "badToken", message: MSG.ar.badToken }, cors, 400);
  }
  const auth = request.headers.get("authorization") || "";
  const bearer = auth.replace(/^Bearer\s+/i, "").trim();
  const { res, data } = await callRpc(env, "suggestion_status", { p_id: id, p_token: token }, bearer);
  if (!res.ok) {
    console.error("[suggestions] status failed", res.status);
    return json({ ok: false, error: "server", message: MSG.ar.server }, cors, 502);
  }
  if (!data?.ok) {
    const reason = data?.reason === "expired" ? "expired" : data?.reason === "not_found" ? "notFound" : "badToken";
    return json({ ok: false, error: reason, message: MSG.ar[reason] }, cors, 200);
  }
  return json({ ok: true, suggestion: data, message: "" }, cors);
}

/** تعديل الاقتراح خلال 15 دقيقة. */
export async function handleSuggestionEdit(request, env, cors) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ ok: false, error: "badToken", message: MSG.ar.badToken }, cors, 400);
  }
  const id = String(payload?.id || "").trim();
  const token = String(payload?.token || "").trim();
  const title = String(payload?.title || "").trim().slice(0, 200);
  const body = String(payload?.body || "").trim();
  if (!id || token.length < 16) {
    return json({ ok: false, error: "badToken", message: MSG.ar.badToken }, cors, 400);
  }
  if (body.length < 8) return json({ ok: false, error: "empty", message: MSG.ar.empty }, cors, 400);
  if (body.length > 4000) return json({ ok: false, error: "tooLong", message: MSG.ar.tooLong }, cors, 400);

  const auth = request.headers.get("authorization") || "";
  const bearer = auth.replace(/^Bearer\s+/i, "").trim();
  const { res, data } = await callRpc(
    env,
    "edit_suggestion",
    { p_id: id, p_token: token, p_title: title, p_body: body },
    bearer,
  );
  if (!res.ok) {
    const [status, key] = rpcError(res, data);
    return json({ ok: false, error: key, message: MSG.ar[key] }, cors, status);
  }
  return json({ ok: true, expires_at: data?.expires_at || null, message: MSG.ar.updated }, cors);
}

/** حذف الاقتراح خلال 15 دقيقة. */
export async function handleSuggestionDelete(request, env, cors) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ ok: false, error: "badToken", message: MSG.ar.badToken }, cors, 400);
  }
  const id = String(payload?.id || "").trim();
  const token = String(payload?.token || "").trim();
  if (!id || token.length < 16) {
    return json({ ok: false, error: "badToken", message: MSG.ar.badToken }, cors, 400);
  }
  const auth = request.headers.get("authorization") || "";
  const bearer = auth.replace(/^Bearer\s+/i, "").trim();
  const { res, data } = await callRpc(env, "delete_suggestion", { p_id: id, p_token: token }, bearer);
  if (!res.ok) {
    const [status, key] = rpcError(res, data);
    return json({ ok: false, error: key, message: MSG.ar[key] }, cors, status);
  }
  return json({ ok: true, message: MSG.ar.deleted }, cors);
}
