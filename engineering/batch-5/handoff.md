# Batch 5 handoff

Read this first in a new session. The decision and its evidence are in the [acceptance report](report.md#final-completion-decision).

## Repository state

| Item | Value |
| --- | --- |
| Branch | `main` (GitHub `Perez25882/flowdesk`). On 2026-12-03 every earlier branch, `codex/batch-5-product` included, was merged into `main` (`93c0e6f`, tree identical to `f42fcb9`) and deleted; only `main` and `launch` remain |
| Tested SHA | `cea2554`: all 18 acceptance steps exited 0 ([run log](evidence/cea2554/final-summary.txt)). The earlier candidate `2fc130c` and its run are kept in the report. Later commits change only `engineering/` documentation and evidence |
| Ancestry | Descends from approved Batch 4 `98f0022acffa1af3b007e9a2e20f8bd3b1547224` and from the earlier remote tip `73efdd4a6be92bb38d66c3d80bb2be0c6fb7c13a` |
| Preserved checkout | The separate `launch` worktree at `C:/Users/DELL/Downloads/flowdesk-docs` was not reset, cleaned or committed to |
| Prisma and lockfile | No change since the remote tip. The only Batch 5 migration is `20261116180000_inbox_ownership` ([ADR 0012](../adr/0012-conversation-state.md)) |

## Completed in the completion assignment

- **A. Conversation ownership and read state.** Supervisor reassignment against an assignee release is serialized; a demoted assignee reads as unassigned and leaves the assignee list. Per-reader unread counts follow Mark read and Mark unread on desktop and phone navigation.
- **B. Retail journey.** Registration to fulfilled pickup ran twice on fresh services, plus lost-response and duplicate-click recovery.
- **C. Exceptions, finance, auth and reports.** Expired deposit hold and late signed deposit go to review with exactly one verified payment. Permission removal during an open checkout returns 403 with no provider call. Team deactivation, role change and sign-out end open sessions. Second-tab approval gets 409. Report and CSV exports stay tenant-scoped.
- **D. Control audit.** Every reachable control for six actors (public, retail owner, service owner, manager, operations, delivery) was operated in the compiled app. See the [control register](controls.md) and [triage](controls-triage.json).
- **E. Accessibility.** Axe at 1366, 768, 390, 640 and 320 px; keyboard sign-in, skip link, navigation, dialog focus trap and return, and read-state actions. Repairs: phone overflow badge announcement, focus handling for seven controls that replace themselves with a confirmation or form, service settings that keep their place and announce saves, and 320 px reflow on bookings.
- **F. Scale and resilience.** 480 orders, 360 appointments, 2,400 messages and 1,001 customers on local PostgreSQL. Slow-network, refresh, concurrency and back/forward checks.
- **G. Security and regression.** Cold build, typecheck, lint and tests; 32 assistant-policy and 431 integration cases (one intermittent, passed 3/3 on rerun); seven browser fixtures; smoke; migrations; backup and restore; diff and secret scans.
- **Defect repaired.** Every customer profile crashed: the web read a flat customer while the API returns `{ customer, orders, payments }`. This predates Batch 5 and was found by the control audit. The workspace journey now opens a profile, so a regression shows in minutes.
- **Fixed on `main` after review (`38fa6e6`).** The header said "Reconnecting" after sign-in until a reload; return-focus flags were never cleared; orders typed in by the shop claimed Flowdesk was still asking for delivery details.

## Not done, needing a person or a later batch

- **Manual screen-reader testing** (NVDA, JAWS, VoiceOver or Narrator) was not performed. Chromium ran headless.
- **Intermittent checks.** Three items failed once under load on `2fc130c`. All passed in the full `cea2554` run on a quiet machine, but two causes were never found; see the [report](report.md#not-verified-and-why).
- **Native 200% and 400% browser zoom** was not performed. The 640 px and 320 px reflow checks are the CSS-pixel equivalents of a 1280 px window at those zoom levels.
- **Batch 6:** live Meta, Paystack, mail and hosted delivery, provider accounts, production deployment and hosted assurance. Separate founder authorization required.

## Unsupported and hidden

These are not shown as controls; see [controls.md](controls.md#unsupported-and-hidden-capabilities):
- changing a staff role from the Team page
- automatic external refunds or transfers
- marking a conversation read by opening it
- live provider connections

## Provider and production risks carried forward

- Synthetic transports stood in for WhatsApp, Paystack and mail; their live behaviour is unverified.
- The scale numbers were measured on one development machine under concurrent load. They are not capacity or latency guarantees.
- An access token stays valid for up to 15 minutes after sign-out. The refresh session is removed at once and revocation-sensitive actions recheck membership.
- Simultaneous deliveries of the same WhatsApp event can receive a retryable 503 when receipt transactions cannot start in time. Meta redelivers and receipts deduplicate, so nothing is lost, but the database pool size needs sizing in Batch 6.
- A WhatsApp message whose provider timestamp falls in the same second as a just-recorded phone ownership start is held for review as `PHONE_OWNER_UNVERIFIED`. It is never misrouted.

## Reproduce

From a short-path archive of the tested SHA (Windows long paths are disabled):

```bash
corepack pnpm install --frozen-lockfile --offline && corepack pnpm db:generate
corepack pnpm run build --force && corepack pnpm run typecheck --force && corepack pnpm run lint --force && corepack pnpm run test --force
FIXTURE_EXTRA_DBS=upgrade,history node apps/api/scripts/disposable-services.mjs -- "node apps/api/scripts/seed-historical-upgrade.mjs && pnpm --filter @flowdesk/api exec vitest run <suites> --maxWorkers=1 --minWorkers=1 --testTimeout=60000 --hookTimeout=180000"
node apps/api/scripts/disposable-services.mjs -- node apps/api/tests/fixtures/<retail-signoff|service-operations|product-workspace|batch-commerce|batch-workflow|access-change>-browser.mjs
CONTROL_AUDIT_OUT=controls.json node apps/api/scripts/disposable-services.mjs -- node apps/api/tests/fixtures/control-audit-browser.mjs
AUDIT_MODE=a11y CONTROL_AUDIT_OUT=a11y.json node apps/api/scripts/disposable-services.mjs -- node apps/api/tests/fixtures/control-audit-browser.mjs
node apps/api/scripts/control-register.mjs controls.json engineering/batch-5/controls-triage.json engineering/batch-5/controls.md
node apps/api/scripts/disposable-services.mjs -- pnpm smoke:fixture
```

`seed-historical-upgrade.mjs` reads the approved Prisma schemas with `git archive`. In an archive without `.git`, set `GIT_DIR` to the repository's git directory for the regression and restore steps (read-only). Browser fixtures need `B2_PLAYWRIGHT` (Playwright package path), `B2_CHROMIUM` (Chromium executable) and `B5_AXE` (axe-core path). They serve the compiled `apps/web/dist` through `release-gateway.mjs`, so build first. In Git Bash, set `MSYS_NO_PATHCONV=1` when passing `AUDIT_ONLY` route patterns. The suite list is in the [verification procedure](report.md#verification-procedure).

## Authorization and next action

The current authorization covers Batch 5 local implementation, verification and pushes to `main` (the founder asked for all work on `main` on 2026-12-03; pushing there deploys nothing, since Render `autoDeploy` is off and no other deployment is connected). It does not cover Batch 6, production deployment, live credentials, real customer data or financial operations.

**Next action:** the founder reviews the [final completion decision](report.md#final-completion-decision) and decides whether to:
- accept Batch 5 for its documented local scope
- arrange the manual screen-reader and native-zoom pass (the items above)
- decide whether opening a conversation should mark it read
- authorize Batch 6 separately

## Source of truth

- [report.md](report.md) for the decision and evidence
- [completion.md](completion.md) for the workstream register
- [controls.md](controls.md) for the control inventory
- [contract.md](contract.md) and [conversation-ownership.md](conversation-ownership.md) for behaviour
- [G0 register](../g0/defects.md) and [milestones](../milestones.md)
