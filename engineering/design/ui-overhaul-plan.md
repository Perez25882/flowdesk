# Flowdesk UI overhaul: design plan (v2, "Ember")

Status: draft for founder review, 2026-12-03. Replaces the rejected "Atelier" direction (cream, crimson, serif), which read as generic and template-made. Nothing in the app changes until a direction is approved.

## What the best SaaS work has in common

Taken from the strongest SaaS, fintech and tech-product shots on Dribbble and Pinterest:

1. **The product is the hero.** The first screen shows the real interface doing its job, not an illustration or a stock photo. Supporting cards float around it to tell the story.
2. **One loud colour on a calm base.** Near-black and soft grey do almost all the work; a single saturated accent marks the one thing to look at.
3. **Big numbers set light.** Headline figures are large and thin; labels are small and quiet. Hierarchy comes from size, not from bold everywhere.
4. **Depth from layering, not borders.** Cards sit in shells and cast long, soft shadows. Thin grey boxes around everything is what makes a UI look like a template.
5. **Grids with rhythm.** Feature sections use cards of different sizes, never three identical boxes with an icon on top.

## Direction: "Ember"

A dark, confident product for people who run a business from their phone. Ink and paper, with one ember-orange signal.

| Token | Hex | Role |
| --- | --- | --- |
| Ink | #0C0C0D | Text, hero and sign-in panels, primary dark buttons, active navigation |
| Paper | #F3F2EF | App and page canvas |
| Card | #FFFFFF | Cards, tables, inputs |
| Signal | #FF5A1F | The one accent: main call to action, "needs you", today's bar, focus ring |
| Signal tint | #FFEDE5 | Backgrounds behind signal text |
| Muted | #6E6D69 | Secondary text |
| Status | green #16703A on #E5F3EA (paid, fulfilled), amber #9A5208 on #FDF1DF (pending), ink tint (processing), grey (cancelled) |

Type: **Geist** for everything, **Geist Mono** for order numbers, times and micro-labels. Display sizes 84/56/40 at weight 500 with tight tracking; key figures at weight 300.

Shape: 8-point spacing, cards radius 20 to 28 inside a 6 to 8 px shell (double bezel), pill buttons with the arrow in its own circle, 1.5-stroke line icons drawn for Flowdesk.

Motion (for the build, not the mocks): one spring curve, cubic-bezier(0.32, 0.72, 0, 1), on transform and opacity only.

## Content rules

- Real features and real plan data from `apps/web/src/config/plans.ts`: Starter GHS 150, Business GHS 350, Growth GHS 700, 14-day trial.
- No invented customer counts, revenue claims, reviews or logos on marketing pages. Figures inside product screenshots are sample shop data.
- Copy names the buyer and the job: shops in Ghana that sell on WhatsApp.

## Process

Pages are designed as HTML first (real fonts and rendering, free to iterate), checked in a browser, then imported into the Figma file once per page to save Figma credits.

1. **This round:** landing page, sign in, dashboard overview.
2. **Next:** register and onboarding, orders (list, board, drawer), messages.
3. **Then:** customers, bookings, products, payments.
4. **Last:** reports, team, settings and billing, empty and error states, 404, mobile.
