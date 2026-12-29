const DEFAULT_CORS = {
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
  Vary: "Origin",
};

/**
 * Echo the caller's origin back only when it is on the allow list.
 * No cookies are involved, so this is about keeping stray sites from
 * talking to the worker, not about credentials.
 */
export function corsHeaders(origin, env) {
  const allowed = String(env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const ok = origin && (allowed.includes("*") || allowed.includes(origin));
  return {
    ...DEFAULT_CORS,
    "Access-Control-Allow-Origin": ok ? origin : allowed[0] || "*",
  };
}

export function json(obj, cors, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...cors,
    },
  });
}
