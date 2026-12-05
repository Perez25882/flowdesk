# One real shop on Flowdesk: what has to be connected

Written 4 Dec 2026 from the code on `ui/ember` and the names (not values) set in the
local `.env`. The long-form legal path is in `docs/GO-LIVE-RUNBOOK.md` (local, not in
git). This file is the shortest path to **one pilot shop with real customers**.

## The shape of it

```
Customer's WhatsApp ──> Meta Cloud API ──webhook──> API (Render) ──> Postgres (Supabase)
                                                      │  ├─> Redis (queues, locks)
Owner's browser ──> Web app (static host) ──HTTPS─────┘  ├─> AI model (replies)
                                                         ├─> Storage (photos, screenshots)
Paystack ──webhook──────────────────────────────────────>├─> Paystack (links, plans)
                                                         └─> Email (invites, alerts)
```

The API refuses to start in production unless WhatsApp, storage, billing, email and
`FRONTEND_URL` are all configured (`apps/api/src/config/env.ts:338`). So every row
marked below has to exist before the first boot, even for one shop.

## What to connect

| # | Service | What it does | Today | Needed for the pilot | Who |
|---|---|---|---|---|---|
| 1 | **Domain + HTTPS** | Meta and Paystack must reach the API; Meta checks the privacy page | none | `app.` and `api.` on a domain you own | You buy, I configure |
| 2 | **Postgres (Supabase)** | All shop data | local only | A project in the EU (Frankfurt); two connection strings | You create, I migrate |
| 3 | **Redis (Render Key Value)** | Queues, locks, plan state | local only | Declared in `render.yaml` already | Created with the API |
| 4 | **API host (Render, Starter)** | Runs the API and every worker | `render.yaml` ready, `autoDeploy: false` | Paid plan (a free one sleeps and loses webhooks) | You create, I set it up |
| 5 | **Web host** | The dashboard and landing page | **not in `render.yaml`** | Add a static site (Render or Vercel) | I add it |
| 6 | **Meta app** | WhatsApp for every shop | App id, secret, config id, verify token set | Webhook URL set to the live API; Embedded Signup allowed for the pilot owner | You in Meta, I verify |
| 7 | **Pilot shop's WhatsApp number** | The number customers message | test number only (+1 555…) | A real number the shop owns, connected via "Connect WhatsApp" in Settings | Shop owner |
| 8 | **Message templates** | Messages outside the 24 h window (receipts, reminders, booking notices) | Flowdesk submits its 11 templates (customer updates, owner alerts) to each shop's account on connect; payment-reminder and service-reminder templates are still the shop's own | Approved in Meta (Settings → WhatsApp shows it) | Automatic; you check Settings |
| 9 | **AI model** | Answers, orders, bookings | NVIDIA + Groq keys set (free tiers, slow or rate-limited) | A paid key (Anthropic is the code's default) for steady replies | You buy, I set and test |
| 10 | **Storage (Supabase Storage)** | Product photos, MoMo screenshots | **empty** | A private bucket and an S3 key pair | You create, I wire |
| 11 | **Email (Resend)** | Staff invites, alerts | **empty** | Account and a verified sending domain (DNS) | You create, I add DNS records |
| 12 | **Paystack** | Payment links and plan billing | **placeholder keys** | See "Payments for the pilot" | You |
| 13 | **Legal page values** | `/privacy` and `/terms` | six `VITE_LEGAL_*` empty | Company name, address, numbers, email, date | You supply |
| 14 | **Sentry** (optional) | Error alerts | empty | Recommended: you hear about failures before the shop does | You create, I wire |

## Payments for the pilot

Live Paystack keys need business registration and a TIN (runbook, Blocker 3). The pilot
does not have to wait:

- The API boots with Paystack **test** keys (it only checks that keys exist).
- A payment link also needs the shop's Paystack subaccount (`requirePayoutReady`). With
  none set, links are refused, so no customer is ever sent a test-mode link. The owner
  must **not** fill in Settings → Payouts during the pilot: with test keys that would
  create a test subaccount and switch test-mode links on.
- The shop takes MoMo directly. Customers send a screenshot and the owner confirms it in
  Payments, which is the fully tested flow (`engineering/automations/03-screenshot.png`).
- When live keys arrive, set them, add the shop's subaccount, and links switch on.

To confirm before relying on it: boot once with test keys on staging.

## Meta limits that apply to a pilot

- Before Business Verification a portfolio can start conversations with about 250
  customers a day, which is plenty for one shop.
- A number cannot be on the normal WhatsApp app and the Cloud API at the same time. The
  owner either uses a new number or moves the existing one (old app chats do not come
  along). Decide this with the owner first.
- While the Meta app is in development mode, only people with a role on the app can run
  Embedded Signup. Add the pilot owner as a tester, or complete App Review.
- Check each of these against Meta's current rules on the day: they change.

## Order of work

1. You: domain, Supabase, Render, Resend, storage bucket, AI key, legal values.
2. Me: add the web static site to `render.yaml`; write a preflight script that checks
   every setting is present (names only, never values); prepare the DNS records you
   paste; run migrations; deploy to **staging** first and run the smoke test.
3. You: point the Meta webhook at the live API; add the pilot owner as an app tester;
   submit templates.
4. Shop owner: signs up, connects their number, adds products, sets delivery zones.
5. Both: run the pilot script below with two or three friendly customers, then open it up.

## Pilot script (one afternoon)

1. A customer asks about a product. Check the answer matches price and stock.
2. They order. Check the order on the board with the right delivery fee.
3. They pay by MoMo and send a screenshot. The owner confirms it. Check the receipt arrives.
4. The owner marks it ready, then delivered. Check the customer gets each message.
5. Someone asks for a discount below the floor price. Check it lands in "Needs you".
6. The owner replies from the phone. Check the assistant goes quiet in that chat.
7. If the shop takes bookings: book, get the reminder, mark complete.
8. Next morning: the summary is on the dashboard.

Anything that fails here is fixed before a second shop joins.
