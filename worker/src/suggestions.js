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

  const name = String(rec.username || "").trim() || "بدون اسم";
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
    `الاسم: ${name}`,
    `الوقت: ${when}`,
    id ? `المعرّف: ${id}` : "",
    "",
    isSupport ? "الرسالة:" : "النص:",
    body || "(فاضي)",
  ]
    .filter((l) => l !== "")
    .join("\n");

  const html = `<!doctype html><html dir="rtl" lang="ar"><body style="margin:0;background:#f6f4ee;padding:24px;font-family:system-ui,'Segoe UI',Tahoma,sans-serif">
  <div style="max-width:560px;margin:0 auto;background:#fffdf7;border:1px solid #e6e1d5;border-radius:18px;padding:22px">
    <h2 style="margin:0 0 4px;font-size:18px;color:#1f4d3a">${esc(isSupport ? "رسالة دعم على صلاتك" : "اقتراح جديد على صلاتك")}</h2>
    <p style="margin:0 0 6px;font-size:12px;color:#7a7466">النوع: <strong>${esc(typeLabel)}</strong></p>
    <p style="margin:0 0 16px;font-size:13px;color:#7a7466">${esc(when)}</p>
    ${isSupport ? "" : `<p style="margin:0 0 10px;font-size:15px;color:#222"><strong>العنوان:</strong> ${esc(title || "(بدون عنوان)")}</p>`}
    <p style="margin:0 0 10px;font-size:15px;color:#222"><strong>الاسم:</strong> ${esc(name)}</p>
    <div style="margin:14px 0 0;padding:14px;background:#f6f4ee;border-radius:12px;font-size:14px;line-height:1.9;color:#222;white-space:pre-wrap">${esc(body || "(فاضي)")}</div>
    ${id ? `<p style="margin:14px 0 0;font-size:11px;color:#9a937f">ID: ${esc(id)}</p>` : ""}
  </div>
</body></html>`;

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
    empty: "اكتب اقتراحك الأول قبل الإرسال.",
    tooLong: "الاقتراح طويل أوي — خليه أقصر شوية.",
    rateLimited: "بعته اقتراح قريب، استنى شوية وجرّب تاني.",
    server: "مقدرناش نبعت الاقتراح دلوقتي، جرّب تاني بعد شوية.",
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

  if (body.length < 3) return fail(400, "empty");
  if (body.length > 4000) return fail(400, "tooLong");

  const ip =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for") ||
    "unknown";

  // حد بسيط: اقتراح واحد كل 20 ثانية، و5 في الساعة من نفس العنوان
  try {
    const gapKey = `sug:gap:${ip}`;
    if (await env.SALATI_KV.get(gapKey)) return fail(429, "rateLimited");
    await env.SALATI_KV.put(gapKey, "1", { expirationTtl: 20 });

    const hourKey = `sug:hour:${ip}:${Math.floor(Date.now() / 3600000)}`;
    const count = Number((await env.SALATI_KV.get(hourKey)) || 0);
    if (count >= 5) return fail(429, "rateLimited");
    await env.SALATI_KV.put(hourKey, String(count + 1), { expirationTtl: 3700 });
  } catch (err) {
    console.error("[suggestions] kv rate limit failed", String(err?.message || err));
    return fail(503, "server");
  }

  const auth = request.headers.get("authorization") || "";
  const token = auth.replace(/^Bearer\s+/i, "").trim();
  const key = env.SUPABASE_PUBLISHABLE_KEY;
  if (!env.SUPABASE_URL || !key) return fail(500, "server");

  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/submit_suggestion`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${token || key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p_title: title, p_body: body, p_username: name || null }),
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

  console.log("[suggestions] received", JSON.stringify({ id: data, anon: !token, len: body.length }));
  return json({ ok: true, id: data, message: MSG[lang].ok }, cors);
}
