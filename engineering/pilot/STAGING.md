# Staging: Flowdesk on the internet, with no real money and no real customers

Written 4 Dec 2026 from `render.yaml`, `apps/api/src/config/env.ts` and the route table.
Staging is a full copy of the system on real hosts, built from **test accounts only**.
Nothing here goes live. When staging passes, `PILOT-GO-LIVE.md` covers the real thing.

## The rules for staging

- Every account and key is a **staging or test** one: test Paystack keys, a separate
  Supabase project, separate Render services. Never reuse a production key here.
- No real customers. Only you, the team, and two or three friends who know it is a test.
- The API runs with `NODE_ENV=production`, so staging fails the same way production
  would. The API then **refuses to start** until WhatsApp, storage, billing, email and
  `FRONTEND_URL` are all set (`env.ts:338`). That is on purpose.
- Nothing is deployed until you say yes. `autoDeploy` stays off.

## Step 0: Run it on your own computer (done, 4 Dec)

Already running on this machine, with made-up keys and a throwaway database:

| Part | Address | Status |
|---|---|---|
| Postgres 17 | 127.0.0.1:55432, database `flowdesk_staging` | 40 migrations applied |
| Redis (Memurai) | 127.0.0.1:16380 | connected |
| API | http://127.0.0.1:3101/health | `{"status":"ok","db":"connected","redis":"connected"}` |
| Web | http://localhost:4791 | signed in as the test shop "Staging Kitchen"; dashboard loads, every API call 200 |

Running locally proves the code, the migrations and the sign-in work. It cannot prove
WhatsApp, Paystack, email or storage, because Meta and Paystack must be able to reach the
API from the internet. That is what steps 1 to 9 are for.

## Step 1: A domain for staging (you)

- Use a subdomain of a domain you own, for example `staging.yourdomain.com` for the web
  app and `api.staging.yourdomain.com` for the API.
- Render gives free `*.onrender.com` addresses, which are enough to start. You need your
  own domain only for the email sender (step 5) and later for Meta's privacy-page check.

## Step 2: Database: a Supabase project just for staging (you, then me)

1. You: create a new Supabase project named `flowdesk-staging`, region **Frankfurt**
   (`eu-central-1`), on the free plan. Save the database password in your password manager.
2. You: from Project Settings → Database, copy two connection strings:
   - **Transaction pooler** (port 6543), with `?pgbouncer=true` added. This is `DATABASE_URL`.
   - **Direct connection** (port 5432). This is `DIRECT_URL`, used by migrations.
3. Migrations run by themselves before every staging deploy (`preDeployCommand` in
   `render.staging.yaml`), right after the preflight check passes.

## Step 3: API and Redis on Render (you create, I configure)

1. You: create a Render account and connect it to the GitHub repo.
2. Done: `render.staging.yaml` at the repo root. It is a copy of `render.yaml` with:
   - the names `flowdesk-api-staging`, `flowdesk-redis-staging`, `flowdesk-web-staging`,
   - `branch: ui/ember`. Render builds from GitHub, so this branch must be **pushed**
     first. That needs your yes; it is not pushed today.
   - the plan kept at **starter**. A free API sleeps and Meta's webhooks get lost, so
     staging would hide the exact failure we most need to see.
3. You: in Render → Blueprints, apply `render.staging.yaml`. Render asks for each
   `sync: false` value. Paste them from steps 2 and 4 to 9.
4. Generate the three secrets on your own machine, never in a chat. Run this twice, once
   for `JWT_SECRET` and once for `JWT_REFRESH_SECRET`:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

   And this once, for `ENCRYPTION_KEY`:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Staging gets its own three; production gets different ones.

## Step 4: The web app (me)

The web app calls the API at the **relative** address `/api/v1` (`apps/web/src/lib/api.ts:10`).
It has no setting for another host. So the web host must forward `/api/*` to the API:

- Done: `flowdesk-web-staging` in `render.staging.yaml`:
  - build `pnpm install --frozen-lockfile && pnpm --filter @flowdesk/shared build && pnpm --filter @flowdesk/web build`
    (this exact build passed on 4 Dec)
  - publish folder `apps/web/dist`
  - one rewrite `/api/*` to `https://flowdesk-api-staging.onrender.com/api/*`, then `/*`
    to `/index.html` for page links. If Render gives the API a different address, change
    that line to match.
- Not yet proven: that Render forwards `/api/*` to another host this way. The first
  deploy shows it; if not, the fallback is the same as below.
- Set `FRONTEND_URL` on the API to the web address, for example `https://staging.yourdomain.com`.
- **To check on staging:** live updates use server-sent events (`/api/v1/sse/connect`). Some
  proxies hold these back. If the dashboard does not update live, the fix is to point
  the web at the API directly. That is a small code change, which I would make then.

## Step 5: Email with Resend (you, then me)

1. You: create a Resend account and add the domain from step 1.
2. Me: walk you through the DNS records Resend shows (SPF, DKIM). You add them at your
   domain registrar and wait for "Verified".
3. Values: `RESEND_API_KEY`, and `RESEND_FROM_EMAIL` such as `staging@yourdomain.com`.
4. Check: on staging, request a password reset for the test owner and see the email arrive.

## Step 6: Photo storage with Supabase Storage (you, then me)

1. You: in the staging Supabase project, Storage → New bucket `flowdesk-staging`,
   **private** (not public).
2. You: Storage → Settings → S3 access keys → New key. Copy the two values once.
3. Values: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_BUCKET=flowdesk-staging`,
   `AWS_REGION=eu-central-1`, `S3_ENDPOINT=https://<project-ref>.supabase.co/storage/v1/s3`.
4. Check: upload a product photo, then send a MoMo screenshot from WhatsApp and see it in Payments.

## Step 7: Paystack in test mode (you)

1. You: in the Paystack dashboard, keep the **Test mode** switch on. Copy the test
   secret key (`sk_test_…`) and test public key (`pk_test_…`).
2. Values: `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY`. Leave the plan codes empty.
3. You: Settings → API Keys & Webhooks → **Test** webhook URL:
   `https://<api-staging-host>/api/v1/webhooks/paystack`.
4. On staging (unlike the pilot) you **may** fill in Settings → Payouts with Paystack's
   test bank details. That creates a test subaccount, so payment links switch on and
   you can pay them with Paystack's published test cards. No money moves in test mode.
5. Check: send a payment link, pay it with a test card, see the order turn paid and the
   receipt arrive on WhatsApp.

## Step 8: WhatsApp through Meta (you in Meta, me to check)

Staging runs as production, and production **refuses** a single shared number
(`META_ACCESS_TOKEN` and `META_PHONE_NUMBER_ID` must not be set). Every shop connects its
own number through Embedded Signup, on staging too. So:

1. You: use the existing Meta app for staging, or create a second one named
   "Flowdesk Staging". A Meta app has one webhook address, so staging and production
   cannot share an app later.
2. Values: `META_APP_ID`, `META_APP_SECRET`, `META_CONFIG_ID` (Embedded Signup
   configuration), `META_VERIFY_TOKEN` (any long random text you choose),
   `META_WEBHOOK_SECRET` (the app secret, used to check Meta's signatures).
3. You: WhatsApp → Configuration → Webhook:
   - Callback URL `https://<api-staging-host>/api/v1/webhook`
   - Verify token: the same `META_VERIFY_TOKEN`
   - Subscribe to the `messages` field.

   Meta calls the API to verify it, so the API must already be running (step 10).
4. You: App roles → add each tester. While the app is in development mode, only people
   with a role can run Embedded Signup or message the number.
5. A number for staging: a spare SIM that is **not** on the WhatsApp app. Whether Meta's
   free test number can be connected through Embedded Signup is not confirmed; if it can,
   use it.
6. Templates: submit the drafts from `docs/META-TEMPLATES.md` now. Approval takes hours
   to days, and staging is where you see whether the names match.

## Step 9: The AI model (you, then me)

1. You: an API key from the model provider. The code defaults to Anthropic
   (`AI_PROVIDER=anthropic`, `ANTHROPIC_API_KEY`); `render.yaml` today says NVIDIA.
   Set a low spending limit in the provider's console.
2. Me: run `apps/api/scripts/eval-assistant.ts` against it and report how the replies score.

## Step 10: First boot and checks (me, after your yes)

1. Done: `apps/api/scripts/staging-preflight.mjs`. Render runs it before every staging
   deploy. It stops the deploy, and prints what to fix **by name only**, when:
   - `NODE_ENV` is not `production`, or `FRONTEND_URL` is not an https address,
   - either Paystack key is **not a test key** (a live key on staging is refused),
   - `S3_ENDPOINT` or the key for the chosen `AI_PROVIDER` is missing,
   - anything the API itself would refuse at boot is missing or malformed.
   Tested on 4 Dec with made-up values: it fails on a live key without printing it,
   and passes a complete set. You can run it yourself after a build:
   `node apps/api/scripts/staging-preflight.mjs`.
2. You say yes. Me: push the branch, then trigger the first deploy in Render (manual,
   `autoDeploy: false`).
3. Me: check, in order:
   - `https://<api-staging-host>/health` shows db and redis connected
   - Meta's webhook verification succeeds
   - sign up a new test shop from the staging web address
   - connect the staging number through Settings → Connect WhatsApp
4. Note: the built-in smoke test (`pnpm smoke`) only runs against a **local** API
   (`smoke-config.mjs` refuses any non-loopback address), so on staging we test by hand
   with real phones (step 11).

## Step 11: The staging test script (both of us, one afternoon)

Run the eight steps of the pilot script in `PILOT-GO-LIVE.md`, plus these, which only
staging can show:

| # | Check | Pass when |
|---|---|---|
| 1 | Message the staging number from a tester's phone | Reply in under 10 seconds |
| 2 | Send a photo of a product | Stored, shows in the chat |
| 3 | Pay a link with a Paystack test card | Order paid, receipt on WhatsApp |
| 4 | Send a MoMo screenshot, confirm it in Payments | Receipt arrives |
| 5 | Invite a staff member | Invite email arrives, they can sign in |
| 6 | Restart the API in Render mid-conversation | No message lost; the reply comes after restart |
| 7 | Leave it overnight | Morning summary on the dashboard; reminders sent on time |
| 8 | Suspend Redis for a minute | API reports unhealthy, recovers when Redis returns |

Write down every failure. Each is fixed and re-run on staging before the pilot.

## Who does what

| You (accounts only you can open) | Me (code, config and checks) |
|---|---|
| Domain, Supabase project, Render account, Resend account | `render.staging.yaml` with API, Redis and web (done) |
| Paystack test keys and test webhook URL | Preflight check, names only, never values (done) |
| Meta app settings, testers, webhook URL, templates | Push the branch, after your yes |
| AI key with a spending limit | Deploy after your yes, then every check above |
| Pasting secrets into Render yourself | Fixing what the test script finds |

Never paste a secret into a chat with me. Paste it into Render. I only need to know
that it is set.

## Cost while staging (check current prices on the day)

The Render starter API and starter Redis are paid monthly. The static site, the Supabase
free plan, the Resend free plan and Paystack test mode cost nothing. The AI key costs what
the testers use, capped by the limit you set.
