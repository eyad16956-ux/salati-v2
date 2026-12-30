# salati-v2 worker

One Cloudflare Worker on the free plan. It does three things:

1. `POST /api/chat` — the assistant «بيان», using Workers AI (no paid API key).
   Matches the contract the app already calls: `{ message, history?, threadId?, trial? }`
   in, `{ reply }` or `{ threadId, reply }` out. Signed-in requests still save
   threads to Supabase, exactly like the old server route did.
2. A cron trigger (`* * * * *`) that sends a Web Push notification in the same
   minute as each prayer, and the daily «وردي» (Quran portion) reminder at the
   time each subscriber picked.
3. Web Push plumbing: VAPID keys generated once and kept in KV, subscribe /
   unsubscribe / per-prayer settings, and subscription storage.

## Routes

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/chat` | assistant reply (trial or signed-in) |
| GET | `/api/public/push/vapid` | the public VAPID key the browser subscribes with |
| POST | `/api/public/push/subscribe` | save a subscription + location + per-prayer settings |
| DELETE | `/api/public/push/subscribe` | remove a subscription |
| POST | `/api/public/push/settings` | change per-prayer on/off and offsets, and the daily wird reminder |
| POST | `/api/public/push/test` | send one notification now |
| GET | `/api/health` | model name, subscription count, VAPID public key |

## KV layout

| Key | Value |
| --- | --- |
| `cfg:vapid` | `{ publicKey, privateKey, subject }` — generated on first use, never in the repo |
| `subs:index` | مصفوفة ids الاشتراكات — الـcron بيقراها بـ`get()` واحدة بدل `list()` كل دقيقة |
| `sub:<sha256(endpoint)>` | subscription, location, timezone, calc method, per-prayer `{enabled, offset}`, daily wird reminder `{enabled, time}`, last sent markers |
| `t:<lat>,<lon>,<method>:<YYYY-MM>` | the whole month of prayer times from aladhan.com (same API the app reads), cached 40 days |

## حدود الخطة المجانية

`list()` على Workers KV = ١٠٠٠ عملية في اليوم، و`get()` = ١٠٠ ألف. الـcron بيشتغل
كل دقيقة (١٤٤٠ مرة)، فكان `list()` في كل دورة بيموت بعد ~١٦ ساعة ويوقف كل الإشعارات.
دلوقتي: `get()` واحدة للفهرس + `get()` لكل مشترك في الدقيقة، و`list()` مرة واحدة بس
أول ما الفهرس يتبني. الحد العملي بقى ~٦٩ مشترك على الخطة المجانية (١٠٠ ألف ÷ ١٤٤٠)؛
لو العدد كبر، الحل خطة مدفوعة أو تخزين كل الاشتراكات في مفاتيح أقل.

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
