# salati-v2 worker

One Cloudflare Worker on the free plan. It does three things:

1. `POST /api/chat` — the assistant «بيان», using Workers AI (no paid API key).
   Matches the contract the app already calls: `{ message, history?, threadId?, trial? }`
   in, `{ reply }` or `{ threadId, reply }` out. Signed-in requests still save
   threads to Supabase, exactly like the old server route did.
2. A cron trigger (`* * * * *`) that sends a Web Push notification in the same
   minute as each prayer.
3. Web Push plumbing: VAPID keys generated once and kept in KV, subscribe /
   unsubscribe / per-prayer settings, and subscription storage.

## Routes

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/chat` | assistant reply (trial or signed-in) |
| GET | `/api/public/push/vapid` | the public VAPID key the browser subscribes with |
| POST | `/api/public/push/subscribe` | save a subscription + location + per-prayer settings |
| DELETE | `/api/public/push/subscribe` | remove a subscription |
| POST | `/api/public/push/settings` | change per-prayer on/off and offsets |
| POST | `/api/public/push/test` | send one notification now |
| GET | `/api/health` | model name, subscription count, VAPID public key |

## KV layout

| Key | Value |
| --- | --- |
| `cfg:vapid` | `{ publicKey, privateKey, subject }` — generated on first use, never in the repo |
| `sub:<sha256(endpoint)>` | subscription, location, timezone, calc method, per-prayer `{enabled, offset}`, last sent markers |
| `t:<lat>,<lon>,<method>:<YYYY-MM>` | the whole month of prayer times from aladhan.com (same API the app reads), cached 40 days |

## Deploy

`.github/workflows/deploy-worker.yml` does it. It needs one repo secret,
`CLOUDFLARE_API_TOKEN`, and derives the account id and KV namespace from it.

## Local

```bash
cd worker
npm install
npx wrangler login          # once
npx wrangler kv namespace create salati-v2-kv   # put the id in wrangler.toml
npx wrangler deploy
npx wrangler tail           # watch the cron
```
