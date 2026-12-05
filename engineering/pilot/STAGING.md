# Staging: Flowdesk on the internet, with no real money and no real customers

Updated 4 Dec 2026. Staging is a full copy of the system on real hosts, built from
**test accounts only**, on **free plans only**. Nothing here goes live. When staging
passes, `PILOT-GO-LIVE.md` covers the real thing.

## The rules for staging

- Every key is a **test** one: Paystack `sk_test_`/`pk_test_`, a staging Supabase
  project, staging Render services. Never a production or live key.
- No real customers. Only you, the team, and two or three friends who know it is a test.
- Free plans only. Nothing on Render, Supabase, Resend or Groq is paid. Never add a card.
- The API runs with `NODE_ENV=production`, so it fails the way production would: it
  **refuses to start** until WhatsApp, storage, billing, email and `FRONTEND_URL` are set.
- Every push to `ui/ember` deploys. Auto-deploy is **On Commit** on both Render services;
  a build that fails the preflight or a migration leaves the old version serving.

## What exists now

| Part | Where | State |
|---|---|---|
| Code | GitHub `Perez25882/flowdesk`, branch `ui/ember` | pushed |
| Database | Supabase project `flowdesk` (ref `owtiikqgiieanytppdnw`), Frankfurt, free | created; migrations run on the first good API build |
| Redis | Render Key Value `flowdesk-redis-staging`, Frankfurt, free, `noeviction` | running; internal URL `redis://red-dc9chu3m8hqs738vqlp0:6379` |
| API | Render web service `flowdesk-api-staging`, Frankfurt, free | created; builds, then the preflight stops it until the secrets are pasted |
| Web | Render static site `flowdesk-web-staging` → https://flowdesk-web-staging.onrender.com | live; rewrites `/api/*` → `https://flowdesk-api-staging.onrender.com/api/*`, then `/*` → `/index.html` |
| Meta app | FlowDesk, App ID 982706711010587, development mode | webhook not set yet (needs the API up) |

The services were created by hand in the Render dashboard, because Render's Blueprint
flow asked for a card even for free plans. `render.staging.yaml` records the same
settings; keep the two in step when changing either.

### What free costs us

- The API **sleeps after 15 minutes** with no traffic and takes about a minute to wake.
  The first WhatsApp message after a quiet spell is slow; Meta retries, so it still
  arrives. Nightly jobs only run while the API is awake.
- Free Redis has 25 MB and **no persistence**: a restart loses queued jobs.
- Free has no pre-deploy step, so the end of the **build** runs the preflight and the
  migrations. A failed check fails the build and the old version keeps serving.

## Settings on the API (Render → flowdesk-api-staging → Environment)

Already set (not secret): `NODE_ENV=production`, `TRUST_PROXY=1`, `LOG_LEVEL=info`,
`REDIS_URL`, `FRONTEND_URL=https://flowdesk-web-staging.onrender.com`,
`META_API_VERSION=v25.0`, `META_APP_ID`, `META_CONFIG_ID`, `AI_PROVIDER=groq`,
`STORAGE_ENDPOINT=https://owtiikqgiieanytppdnw.storage.supabase.co/storage/v1/s3`,
`STORAGE_REGION=eu-central-1`, `STORAGE_BUCKET=flowdesk-staging`.

**You paste the secrets** (Environment → Add from .env). A ready file with the generated
and copied values, and five `REPLACE_ME` lines, was prepared on your machine. Fill:

1. `DATABASE_URL`: Supabase → Connect → **Transaction pooler** (port 6543), with
   `?pgbouncer=true` added at the end.
2. `DIRECT_URL`: Supabase → Connect → **Session pooler** or Direct (port 5432). Used by migrations.
3. `STORAGE_ACCESS_KEY_ID` and `STORAGE_SECRET_ACCESS_KEY`: first Supabase → Storage →
   New bucket `flowdesk-staging`, **private**; then Storage → S3 Connection → New access key.
4. `RESEND_API_KEY`: resend.com, free account → API Keys. `RESEND_FROM_EMAIL` is set to
   `onboarding@resend.dev`, Resend's test sender, which only delivers to the email you
   signed up to Resend with. Add your own domain later to email anyone.

Then push, or Manual Deploy → Deploy latest commit. The preflight prints any setting still missing,
**by name only, never the value**, and refuses live Paystack keys.

Never paste a secret into a chat. Paste it into Render.

## WhatsApp through Meta

Staging runs as production, and production **refuses** a single shared number
(`META_ACCESS_TOKEN` and `META_PHONE_NUMBER_ID` must not be set). Every shop connects its
own number through Embedded Signup, on staging too.

Once `https://flowdesk-api-staging.onrender.com/health` answers:

1. Meta app → WhatsApp → Configuration → Webhook:
   - Callback URL `https://flowdesk-api-staging.onrender.com/api/v1/webhook`
   - Verify token: the same `META_VERIFY_TOKEN` as in Render
   - Subscribe to the `messages` field.
2. App roles → add each tester. In development mode only people with a role can run
   Embedded Signup or message the number.
3. A number: a spare SIM that is **not** on the WhatsApp app.
4. Templates: nothing to do by hand. When a shop connects, Flowdesk submits its 11 templates
   (8 customer updates, 3 owner alerts) to that shop's own WhatsApp account and rechecks every 6 hours; Settings →
   WhatsApp shows each one as approved, waiting or rejected. Approval takes minutes to days.

Becoming a **Tech Provider** (so shops outside your testers can connect) needs Business
Verification and App Review in the Meta app. Both are yours to start; Meta charges nothing
for either.

## What WhatsApp costs (Meta's pricing, checked 4 Dec 2026)

- Meta bills **per message**. Replies inside 24 hours of the customer's last message
  ("service" messages) are free up to **1,000 per month per business number**.
- Templates (order updates, reminders, marketing) are charged per message, by country.
- As a Tech Provider, each shop's WhatsApp account is billed **to the shop's own payment
  method**, not to Flowdesk. With no card on a shop's account, Meta stops delivering paid
  messages once the free ones are used.

Check https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing
on the day; prices change.

## The AI

`AI_PROVIDER=groq`, model `qwen/qwen3.8-27b` by default (override with `ASSISTANT_MODEL`).
Groq's free tier has rate limits; a busy afternoon of testing can hit them. What the
assistant does when Groq refuses is one of the things to watch on staging.

## First boot checks (after the secrets are in)

1. `https://flowdesk-api-staging.onrender.com/health` shows db and redis connected.
2. `https://flowdesk-web-staging.onrender.com` loads and signing up a test shop works
   (this proves the `/api/*` rewrite).
3. Meta's webhook verification succeeds.
4. Settings → Connect WhatsApp with the staging number.

The built-in smoke test (`pnpm smoke`) only runs against a **local** API, so on staging
we test by hand with real phones.

## The staging test script (both of us, one afternoon)

Run the eight steps of the pilot script in `PILOT-GO-LIVE.md`, plus these:

| # | Check | Pass when |
|---|---|---|
| 1 | Message the staging number from a tester's phone | Reply in under 10 seconds (after the API is awake) |
| 2 | Send a photo of a product | Stored, shows in the chat |
| 3 | Pay a link with a Paystack test card | Order paid, receipt on WhatsApp |
| 4 | Send a MoMo screenshot, confirm it in Payments | Receipt arrives |
| 5 | Invite a staff member | Invite email arrives (to your Resend email until a domain is added) |
| 6 | Restart the API in Render mid-conversation | The reply comes after restart |
| 7 | Leave it idle 20 minutes, then message | It wakes and replies within about a minute |

Write down every failure. Each is fixed and re-run on staging before the pilot.
