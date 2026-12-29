import webpush from "web-push";

const VAPID_KEY = "cfg:vapid";

// A first-run race between two isolates could generate two key pairs. Keeping
// the generated record in the isolate and re-reading KV after the write makes
// the stored pair win almost always.
let cached = null;

export async function getVapid(env) {
  if (cached) return cached;

  const stored = await env.SALATI_KV.get(VAPID_KEY, "json");
  if (stored && stored.publicKey && stored.privateKey) {
    cached = stored;
    return stored;
  }

  const keys = webpush.generateVAPIDKeys();
  const record = {
    publicKey: keys.publicKey,
    privateKey: keys.privateKey,
    subject: env.VAPID_SUBJECT || "https://eyad16956-ux.github.io/salati-v2/",
    createdAt: new Date().toISOString(),
  };
  await env.SALATI_KV.put(VAPID_KEY, JSON.stringify(record));

  const after = await env.SALATI_KV.get(VAPID_KEY, "json");
  const winner = after && after.privateKey ? after : record;
  cached = winner;
  return winner;
}

/**
 * Encrypt + sign with web-push, then send with the platform fetch.
 * Returns the push service's HTTP status.
 */
export async function sendPush(vapid, subscription, payload) {
  const details = webpush.generateRequestDetails(subscription, JSON.stringify(payload), {
    vapidDetails: {
      subject: vapid.subject,
      publicKey: vapid.publicKey,
      privateKey: vapid.privateKey,
    },
    TTL: 600,
    urgency: "high",
    contentEncoding: "aes128gcm",
  });

  const headers = { ...details.headers };
  delete headers["Content-Length"];
  delete headers["content-length"];

  const res = await fetch(details.endpoint, {
    method: "POST",
    headers,
    body: details.body,
  });
  return res.status;
}
