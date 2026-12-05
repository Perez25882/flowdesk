# Batch 6 — Flowdesk for almost every business

Status: planned 2026-12-04. Owner request: "make Flowdesk usable by almost everyone; don't
break what already works."

First customer we design against: a mobile beauty artist. Makeup, manicure and pedicure by
appointment (often at the client's home), wig sales, and wig wash/revamp jobs that customers
drop off and collect later. She has no shop; everything arrives on WhatsApp.

## The idea in one paragraph

Today a business picks ONE setup profile (shop *or* appointments). Real small businesses are
mixes. We describe every business as a set of **building blocks** it can combine:

| Block          | What it is                                   | Examples                                   |
|----------------|----------------------------------------------|--------------------------------------------|
| `SELL`         | Products, in stock or made to order          | wigs, clothes, provisions                  |
| `APPOINTMENTS` | Time slots, at your place or the client's     | makeup, nails, barber, consultant          |
| `DROP_OFF`     | Items left with you, ready by a date          | wig revamp, alterations, repairs, laundry  |
| `QUOTES`       | Custom work priced per request               | cakes, decor, printing, furniture          |

Navigation, dashboard sections, onboarding steps, owner alerts and what the assistant offers
all follow from the blocks. Onboarding lets the owner *describe* the business; the AI drafts
the blocks and a starter catalogue; the owner confirms. Nothing is AI-generated at render time:
the AI only chooses among sections we built and test.

## Safety rules for every phase (how we avoid breaking things)

1. **Additive schema only.** New columns default to "no change"; new tables are new. No column
   is dropped or retyped. Migrations are hand-written SQL in `prisma/migrations`, wrapped in
   `BEGIN/COMMIT`, following the existing naming.
2. **Existing businesses see exactly what they see today** until their owner opts in. Blocks
   are *derived* from today's state (profile, `bookingsEnabled`, `serviceSettings.enabled`)
   when not set explicitly, and the derivation is unit-tested against today's rules.
3. **The managed workflow engine is not touched in phase 1.** `WorkflowSettings.profile`
   drives workflow version pinning (v3 commerce, v4 service), and every write bumps
   `revision`, which sends in-flight work to review. Blocks are a separate column, so
   choosing blocks never writes `WorkflowSettings`.
4. **Every phase ships alone**, with its own tests, behind its own owner-facing switch, and is
   verified in the browser before commit. Full api + web test suites and typecheck must pass.
5. **References stay `FD-` compatible** where customers type them, because four regexes
   (`rule-engine.ts:201`, `grounding.ts:93`, `workflow.support.ts:10`,
   `commerce.workflow.ts:40`) look for `FD-`.
6. **No new paid services.** Email uses the Resend account already wired; phone alerts use
   free Web Push; calendars use a subscription feed (no Google/Apple API keys, no OAuth).

## Phase 1 — Building blocks (foundation)

**Goal:** one business can be a shop *and* take bookings *and* (later) drop-offs.

Data
- `businesses.offerings TEXT[] NOT NULL DEFAULT '{}'` with a CHECK that every element is one
  of `SELL, APPOINTMENTS, DROP_OFF, QUOTES`. Empty = "not chosen yet, derive".

Shared logic (`packages/shared/src/offerings.ts`, pure, unit-tested)
- `OFFERINGS`, `type Offering`.
- `resolveOfferings({ offerings, profile, bookingsEnabled, serviceEnabled })`:
  - explicit non-empty set → it, in canonical order;
  - else derive: service profile → `APPOINTMENTS`; anything else → `SELL`;
    plus `APPOINTMENTS` when `bookingsEnabled || serviceEnabled`.
  - Derivation reproduces today's `workspaceFeatures()` exactly (tested case by case).

API
- `GET /businesses/me` adds the stored `offerings` (empty = not chosen); the web resolves them
  with the shared `resolveOfferings`, so there is one derivation, not two.
- `PUT /onboarding/offerings` (owner only, zod: non-empty unique subset) stores the set and
  keeps `bookingsEnabled` in step (`APPOINTMENTS` in set ⇔ true). It does **not** write
  `WorkflowSettings`. Once blocks are chosen, saving a service profile no longer forces
  `bookingsEnabled` on, and the Settings bookings switch adds or removes `APPOINTMENTS`.
- `GET /onboarding` steps follow blocks: catalogue step counts products (SELL) and/or
  services (APPOINTMENTS); hours step required when APPOINTMENTS. Profile-based behaviour is
  kept as the fallback when blocks are not explicit.
- Assistant context: moved to phase 2, where it carries the job types and prices; on its own
  the line would repeat what the product and service lists already say.

Web
- `workspaceFeatures()` reads resolved blocks: Products when SELL, Bookings when
  APPOINTMENTS. A mixed business sees both. Unit tests for every old case.
- Setup: "What do you offer? Pick all that apply" — four large tappable cards with everyday
  examples, before the old profile cards. The old profile choice stays where it is (it still
  picks the automation engine) and is pre-filled from the blocks.
- Settings → Business: the same picker, so an owner can add a block later.

Tests
- shared: derivation table; validation.
- api: offerings PUT (owner 200, staff 403, invalid 400, bookingsEnabled sync), onboarding
  steps for mixed business, `/businesses/me` shape.
- web: `workspaceFeatures` old-vs-new cases.

## Phase 2 — Drop-off jobs and price options

**Goal:** the wig revamp flow end to end.

Data (new tables, all `businessId`-scoped with composite FKs like existing ones)
- `job_types` — name, description, `options` JSON `[{label, priceMinor}]`, `turnarounds`
  JSON `[{label, days, feeMinor}]`, `depositPercent?`, `active`.
- `jobs` — `reference` (`FD-J0001`, per-business counter row, unique), `customerId`,
  `jobTypeId?`, `description`, `optionLabel`, `turnaroundLabel`, `priceMinor`,
  `promisedAt`, `status` (`RECEIVED, IN_PROGRESS, READY, COLLECTED, CANCELLED`),
  `notes`, photos (reuse media storage), timestamps per status.
- `job_events` — append-only history (who, what, when).
- `job_counters` — `(businessId, next)` for short references without Redis.

API: `/jobs` CRUD + `PATCH /jobs/:id/status` (role-checked like orders), `/job-types` CRUD.
Customer notice on READY via the existing customer-notification gates (consent, 24h window,
template outside it: new template key `job_ready`, free-form text and template kept
identical — `wk-customer-templates.test.ts`).

Assistant
- Context gets the business's job types with options, turnarounds and prices, so "I want my
  wig revamped" is answered with *her* price list.
- Context gets the customer's open jobs, so "is my wig ready?" is answered by phone number,
  no code needed. Reference regexes accept `FD-J…` already (`FD-[A-Z0-9]{3,}`); the
  rule-engine `FD-\d{3,}` gets a job branch.
- The assistant may *draft* a job from a chat (owner confirms), never mark it ready.

Web: Jobs page (board by status + due date, overdue in red), job drawer, "New job" form,
job types editor with options and turnarounds, dashboard section "Due today / overdue".

Home service (small, same phase): `ServiceBusinessSettings` already carries `location` and
`deliveryArea`; add an optional travel fee per delivery zone using the existing
`findDeliveryZone` helper, shown in the booking and invoice.

### What phase 2 actually built (2026-12-04)
Built, and simpler than planned where the plan was heavier than the job:
- `job_types` and `jobs` (migration `20261204160000_drop_off_jobs`). Prices are cedis in a
  `Decimal(12,2)` like orders, not minor units. References `FD-J0001` come from
  `max + 1` under a per-business advisory lock, so there is no `job_counters` table. History is
  written to `staff_activity` (`resourceType 'job'`), so there is no `job_events` table.
- `/job-types` (products.read/write) and `/jobs` (orders.create/read, status changes need
  orders.transition). `POST /jobs/:id/status` is guarded on the status the caller saw, so two
  taps cannot both message the customer. Template key `job_ready` (`flowdesk_job_ready`).
- READY reports honestly whether the customer is being messaged. A shop without a working
  WhatsApp connection gets "not told: WhatsApp is not connected yet".
- The assistant reads the price list and the customer's open items, only for shops with the
  DROP_OFF block. Grounding accepts their prices and their own `FD-J` codes only.
- Web: Drop-offs page (board: Received / Working on it / Ready to collect, with due dates),
  price-list editor, "Take in an item" form that suggests price and ready date.

Deferred (not built yet):
- The assistant drafting a job from a chat, and a rule-engine branch for `FD-J` codes (the
  assistant already answers "is my wig ready?" from the customer's open items).
- Photos on jobs, deposits / payment link, the job drawer, dashboard "Due today / overdue".
- Home-service travel fee.
- Templates are automatic (5 Dec): on connect and every 6 hours Flowdesk submits any of its 11
  templates missing from the shop's own WhatsApp account; Settings → WhatsApp shows Meta's verdict.
  Bodies never end on a variable (Meta refuses that), so each sign-off ends with a full stop.

## Phase 3 — Owner alerts on the phone and by email

**Goal:** owners hear about what needs them without opening Flowdesk.

- `notifications` table (per business, per recipient user/staff, kind, title, body, link,
  `readAt`) → a real notification centre behind the bell.
- One `notifyOwner(event)` fan-out: in-app row → Web Push (if subscribed) → email (if opted
  in) → existing WhatsApp owner alert (unchanged, still opt-in because Meta charges).
- Kinds: new order, new booking, booking in 1 hour, chat needs you, payment received, job
  due tomorrow / overdue, low stock, daily summary.
- Web Push: service worker + VAPID keys (env, `features.push`), "Turn on phone alerts"
  button. Works on Android Chrome and on iPhone once Flowdesk is added to the home screen.
  Manifest link added to `index.html`.
- Email: Resend (already wired). Immediate for urgent kinds, a morning digest for the rest.
- Preferences per person and per kind (replaces the three business-level booleans, which
  stay as the defaults).
- Uses the existing row-and-recovery pattern (`dueAt`/`checkedAt`, like
  `ServiceVisitNotice`) so alerts survive restarts.

### What phase 3 actually built (2026-12-04)
- Phone alerts (Web Push) and email for the owner, through one BullMQ queue `owner-alerts`.
  The job id (`kind-refId`) stops an event alerting twice, and retries cover a record that
  is not committed yet. No `notifications` table: the queue is the durable record.
- Kinds: new order (not manual ones), customer booking (assistant or WhatsApp booking, not
  ones the team typed in), chat needs you (every path that flags a message), payment in,
  low stock, and a test alert. The WhatsApp owner alerts are unchanged.
- Settings: "Alerts on your phone" (turn on per phone, test alert, iPhone Home Screen help)
  and two new switches plus "Email me too" (off by default; at most one email per kind
  every 10 minutes). The switches are per shop, used by every channel.
- `public/sw.js` only shows alerts and opens the linked page (no caching). Manifest linked.
- Env: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`. Without them the panel says
  phone alerts are not set up; nothing else changes.

Deferred:
- Alerts for staff, and preferences per person (owner only for now).
- In-app notification centre behind a bell.
- "Booking in 1 hour" (phase 4's calendar reminders cover it), "drop-off due tomorrow /
  overdue", and an email digest instead of the 10-minute email limit.

## Phase 4 — Bookings in the phone's own calendar

**Smart choice:** instead of asking for Google/Apple calendar access (OAuth, app review,
tokens to protect), each owner/staff gets a **private calendar subscription link**
(`webcal://…/calendar/<token>.ics`). One tap adds it to Google Calendar or iPhone
Calendar; bookings and job due dates appear with the phone's own reminders (VALARM), and
stay up to date. Token is hashed at rest (`hashToken` pattern), revocable, rate-limited.
Optional later: Google Calendar two-way sync if owners ask.

### What phase 4 actually built (2026-12-05)
- One private calendar link per shop, owner only: `GET/POST/DELETE /calendar-link`. The
  token (32 random bytes) is shown once; only its SHA-256 is stored
  (`businesses.calendarTokenHash`, unique). A new link replaces the old one at once.
- Feed: `GET /api/v1/calendar/<token>.ics`, no sign-in, 60 requests a minute, 404 for an
  unknown, stopped or deleted shop. Served on the web domain (the `/api/*` rewrite), so the
  address works for Google, which fetches it from its own servers.
- Contents: bookings (booked, confirmed, done) from 30 days back to 180 days ahead, with a
  reminder an hour before; open drop-offs with a ready date as all-day events, reminder at
  08:00. Cancelled bookings and collected jobs drop out on the next refresh.
- Settings: "Bookings in your phone's calendar" with Add to iPhone calendar (webcal), Add to
  Google Calendar, Copy link, Make a new link, Stop this link.
- Limits to know: calendar apps refresh on their own clock (Google every few hours to a
  day; iPhone can be set per subscription). Some apps ignore a subscribed calendar's
  reminders and use their own defaults. A stopped link can still show a copy cached for up
  to 5 minutes.

Deferred:
- A link per staff member showing only their bookings (needs per-staff assignment first).
- Google Calendar two-way sync.

## Phase 5 — Describe your business, AI sets it up

- Setup step 1: "Tell us what you do" — text (voice note later via the same transcription
  path as customer voice notes, if enabled).
- `requestAssistantText({ schema })` (already exists) returns a draft: blocks, business type,
  services (name, duration), products categories, job types (options, turnarounds), and
  questions it could not answer. Prices left blank unless the owner said them.
- The owner sees "Here's your Flowdesk" as a checklist, edits, confirms. Only confirmed items
  are saved, through the same endpoints as manual setup. If the AI fails, the block cards
  still work.

### What phase 5 actually built (2026-12-05)
- Setup page: "Tell us in your own words" box above the block cards. "Set it up for me"
  calls `POST /onboarding/draft` (owner only, 6 a minute, 10–2000 characters), which asks
  the model through `requestAssistantText` and checks the reply (`checkDraft`).
- The check: a price survives only when that amount appears in the owner's words; names are
  trimmed and de-duplicated; durations kept to 5–1440 minutes; blocks implied by the items
  are added (services → APPOINTMENTS, drop-offs → DROP_OFF). Nothing passes unchecked.
- "Here's your Flowdesk": services and drop-off types with tick boxes and price fields, the
  questions the model could not answer, and the block cards ticked for the owner. Continue
  is held until every ticked drop-off price choice has a price (a customer is quoted from
  it); services may go without a price.
- Saving: one call, `POST /onboarding/draft/apply`, after the blocks and profile. It uses the
  same validation as `POST /services` and `POST /job-types`, in one transaction with a
  per-shop lock, and skips names the shop already has, so a double click adds nothing twice.
  (One call instead of many: no half-saved setup when the network drops.)
- Without an AI key, or when the model fails, the owner sees one plain sentence and picks
  the block cards as before.

Deferred:
- Product categories and products (product setup needs stock and photos; the SELL block is
  still ticked).
- Voice notes as the description.

## Phase 6 — Polish that makes it feel effortless

- Dashboard "Today" for mixed businesses: appointments, jobs due, orders to deliver, money in.
- Empty states that teach (e.g. "Add your first wig service").
- Landing page: show the beauty artist, a tailor and a repairer as examples.

### What phase 6 actually built (2026-12-05)
- Overview: a "Drop-offs due" card for shops with the DROP_OFF block (and roles that may
  open Drop-offs): late items first in orange, then today's, and how many are ready to
  collect. Desktop rail beside Bookings today; on the phone, under Next booking. Bookings,
  takings and orders were already there, so the "Today" view is complete without a new page.
- Empty states that teach: Drop-offs with no price list says to start there and opens it;
  the empty price list and "No services yet" offer the owner the phase 5 "describe your
  business" draft.
- Landing: "Who it is for" with the beauty artist, a tailor and a phone repairer, each
  with a sample chat that only shows what Flowdesk does today.

Deferred:
- Hiding order panels for businesses that never sell (orders still arrive from chats for
  every business, so they stay).

## Order and checkpoints

1. Phase 1 → push → owner checks on staging.
2. Phase 2 → the beauty artist can start using Flowdesk.
3. Phase 3 and 4 → alerts and calendar.
4. Phase 5 and 6.

Each phase: tests first for the risky logic, full suites green, browser check, commit,
push to `ui/ember`. Nothing is deployed to production; staging deploys are manual.
