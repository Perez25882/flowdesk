# Batch 5 engineering acceptance

See [completion assignment](#completion-assignment) for the current run. The original Batch 5 record below is retained as historical evidence.

**Recommendation — BLOCKED for full Batch 5 acceptance.** The connected owner and staff workspaces have local verification. General conversation assignment and read state, complete traversal, and manual accessibility evidence still have required work. The [product audit](audit.md), [workspace contract](contract.md) and [continuity file](progress.md) document the implementation and the remaining checks.

## Source

- Branch `main`. The work was done on `codex/batch-5-product`, which was merged into `main` on 2026-12-03 (`93c0e6f`) and deleted.
- Documented approved Batch 4 tested source `98f0022acffa1af3b007e9a2e20f8bd3b1547224`.
- Current development branch base `93a120301eab18f9fae1c151381aa15a5901d022`, checked against GitHub. Runtime and schema matched the approved Batch 4 source before the changes.
- Compiled runtime `5162d95e5de65bd42e37e772d84c69ba3513f6a5`. Full regression fixtures at `47c5689f7bb45370cf4c273e52ba66d11bc39e7e` and final product browser fixture at `e22a4996513f6c22d5860dd755e8a662f3336b86`. Runtime and migration trees are identical across these revisions.
- The separate `launch` worktree was inspected and preserved.

## Verification procedure

Use a short-path disposable checkout and Node 20, pnpm 9, PostgreSQL 17 and Redis or a compatible local Redis server. Use new databases and cache instances on explicit loopback ports, synthetic fixture credentials and application-level transport stubs. See [Batch 3](../batch-3/closure-report.md#reproduction-commands) for G1 environment variables and [Batch 4](../batch-4/report.md#reproduction-commands) for suite selection and historical data. Add `tests/product-workspace.integration.test.ts` to the Batch 4 aggregate. Run the assistant-policy suite separately as in Batch 4.

```powershell
pnpm install --frozen-lockfile --offline
pnpm db:generate
pnpm run build --force
pnpm run typecheck --force
pnpm run lint --force
pnpm run test --force
pnpm db:migrate
pnpm exec prisma migrate status --schema prisma/schema.prisma
pnpm --filter @flowdesk/api exec vitest run tests/product-workspace.integration.test.ts tests/assistant-policy.integration.test.ts --maxWorkers=1 --minWorkers=1 --testTimeout=60000 --reporter=verbose
node apps/api/tests/fixtures/product-workspace-browser.mjs
node apps/api/tests/fixtures/batch-commerce-browser.mjs
node apps/api/tests/fixtures/service-operations-browser.mjs
node apps/api/tests/fixtures/batch-workflow-browser.mjs
pnpm smoke:fixture
```

The browser suites use the compiled API and Vite bundle via the release gateway. Set `B2_PLAYWRIGHT` and `B2_CHROMIUM` to the local installed Playwright entry and Chromium binary. Set `B5_AXE` to a local `axe.min.js` for automated accessibility results. Browser fixtures require disposable IPv4 database and Redis endpoints and intercept nonloopback transport. The static verifier ran on Node 20.19.0 and pnpm 9.12.0. PostgreSQL 17 and the local Redis-compatible Memurai 8 instance used separate disposable databases and ports.

## Observations from development candidates

- The first default test run found six legacy pipeline tests failing. The new outbound suppression check called raw SQL, which the mocked database in those tests could not execute. The check now uses the Prisma delegate. Candidate c4 passed 991 API tests and three web tests, with 207 database-gated skips. Integration checks were run separately.
- The first combined product fixture had a setup timeout and skipped assistant coverage because the assistant environment variables were missing. The dedicated repeat used a fresh loopback database and cache and both fixture variable sets. It passed 36 tests with no skips. Its aggregate read measured 52.7 ms for 480 orders and 360 appointments. Initial thread response for 2,400 messages measured 61.1 ms for 200 rows. These are single injected HTTP fixture measurements without browser time.
- The commerce browser exposed duplicate checkout controls after a partial payment. Two different invoice components used the same React key. They now use separate keys, and the fixture checks the invoice checkout after partial settlement. The product browser also identified an ambiguous selector because the same message was visible in the preview and thread. The selector now checks the conversation region.
- Product browser attempts initially reached the functional checkpoints and exited 1. One attempt was waiting for the wrong staff-login API route. A later attempt reached every checkpoint and waited for cleanup. After using the actual staff-login route and closing the gateway and application HTTP connections, the suite exited 0 on repeated fresh services.

## Executed verification

| Command or evidence | Actual result |
| --- | --- |
| `pnpm install --frozen-lockfile --offline` in a new Git archive | Exit 0. All four workspace projects installed. |
| `pnpm db:generate` | Exit 0. Prisma Client 5.22.0. |
| `pnpm --filter @flowdesk/api exec tsc --build --clean` and `pnpm --filter @flowdesk/web exec tsc --build --clean` | Both exit 0. |
| `pnpm run build --force` | Exit 0 on the clean build. Turbo reports three completed tasks in 2m 53s. |
| `pnpm run typecheck --force` and `pnpm run lint --force` | Both exit 0. Four Turbo tasks each. |
| `pnpm run test --force` | Exit 0. API 991 passed, 208 fixture-gated skipped. Web 3 passed. The shared package has no tests. |
| Full PostgreSQL and BullMQ regression selection from the Batch 4 report, plus the Batch 5 suite | Initial exit 1 with 451 passes and two interruption failures. The final independent fresh-fixture run exited 0. Assistant run 32 passed. Main run 421 passed in 34 files. Combined 453 passed, zero failed or skipped. |
| `pnpm --filter @flowdesk/api exec vitest run tests/product-workspace.integration.test.ts tests/assistant-policy.integration.test.ts --maxWorkers=1 --minWorkers=1 --testTimeout=60000 --reporter=verbose` against new services | Exit 0. 37 passed, zero skipped. Includes five workspace tests and the competing same-draft reply test. |
| `node apps/api/tests/fixtures/product-workspace-browser.mjs` | Final exit 0 with `B5_AXE` set. Public signup, synthetic email verification and saved setup for both profiles, direct route and role checks, forced API 503 with retry, delayed and dropped responses for invoice and manual order, session recovery, keyboard tabs and 25 responsive probes. Axe reported zero violations on the five sampled pages. |
| `node apps/api/tests/fixtures/service-operations-browser.mjs` | Exit 0. Synthetic signed lead, exactly one appointment after a dropped response and refresh, only one checkout, exact verified deposit and assigned repair completion. |
| `node apps/api/tests/fixtures/batch-commerce-browser.mjs` | Final exit 0. Product and variant, manual order, verified checkout and partial balance, packing, pickup, return custody, complaint resolution, interrupted provider state, reminders and tenant switch. |
| `node apps/api/tests/fixtures/batch-workflow-browser.mjs` | Exit 0. Actual owner login, supported approval evidence and decision persisted through the mobile Work Center. |
| `pnpm smoke:fixture` | Exit 0. 53 passed, zero failures. Synthetic revoked messaging credentials correctly produced a provider error. |
| Empty, historical upgrade and historical restore database `pnpm db:migrate` and `pnpm exec prisma migrate status --schema prisma/schema.prisma` | Exit 0 for all three paths. Schema reports 39 applied migrations. The existing historical fixtures and exact PostgreSQL appointment/service/invoice/settlement preservation query passed. `pg_dump` and `pg_restore` exited 0. |
| `git merge-base --is-ancestor 98f0022acffa1af3b007e9a2e20f8bd3b1547224 HEAD` and `git diff --check 93a1203 HEAD` | Both exit 0. The addition scan found zero GitHub token, AWS access key, live Paystack key or private-key marker patterns. No Prisma, lockfile, dependency manifest or deploy config changes. |

The workspace-scale PostgreSQL fixture measured 106.6 ms for overview and 179.1 ms for a 200-message response during the final combined run. The independent workspace run measured 74.1 ms and 69.3 ms. Both used 480 orders, 360 appointments, 2,400 messages and 1,001 customers. The test checks a separate page of earlier history and rejects a foreign cursor. These are single local HTTP injection measurements, outside the browser. Vite reported a 28.81 kB gzipped application entry and a 53.26 kB gzipped React chunk. Comparison to historical latency and bundle budgets remains open.

The first full run found the G1 media `after-queue` crash recovery case still `PENDING` after its immediate one-shot dispatcher call, matching the earlier Batch 4 observation. Process exit can precede PostgreSQL releasing its locks. The fixture now takes a bounded row lock before asking the dispatcher to select available receipts. The Batch 2 interruption test reached `RUNNING` while it expected its independent writer to hold a lock. The old child used the production scheduler's five-second transaction timeout. The fixture now holds the same row lock in its own longer transaction and the parent still exercises the unchanged production scheduler. The fresh targeted run preserved all original one-record, one-effect and rollback assertions. It exited 0 with both cases passing and 39 cases excluded by the name filter.

```powershell
pnpm --filter @flowdesk/api exec vitest run tests/whatsapp-media-echo.integration.test.ts tests/workflow-execution.integration.test.ts --maxWorkers=1 --minWorkers=1 --testTimeout=60000 --reporter=verbose -t 'after-queue|rolls back an interrupted worker'
```

## Acceptance journey inventory

| Journey | Final evidence and remaining scope |
| --- | --- |
| 1. New retail business | Verified across local fixtures. Public registration, synthetic verification mail, retail profile resume, catalogue, variants, manual order, signed settlement and pickup. One uninterrupted signup-to-fulfillment browser run remains open. |
| 2. New service business | Verified local. Service profile, time configuration, signed lead, qualification, recovered hold, signed deposit and assigned repair completion. |
| 3. Customer support | Partial. Browser case inspection and evidenced resolution passed. General conversation assignment and a separate read lifecycle remain open. |
| 4. Owner approval | Verified local. Browser displays the requested action and persists the decision. PostgreSQL verifies stale evidence rejection and the competing reply guard. |
| 5. Staff restriction | Verified for tested controls. Delivery finance and inbox denials, assigned order counts, assigned service, and cross-tenant lookups exercised. |
| 6. Financial management | Verified local. Standalone draft and issue, lost response, partial payment, stale checkout replay and final exact settlement. Owner-only adjustment presentation remains outside the browser assertions. |
| 7. Commerce exceptions | Verified local. Ambiguous provider response, recovery and cancellation, returned-item custody and stock restoration. |
| 8. Service exceptions | Partial. PostgreSQL covers capacity conflicts, late settlement, unavailable resources and stale decisions. Browser exception-path traversal remains open. |
| 9. Mobile daily work | Verified for tested routes. Commerce and service flows at 390 × 844, plus 25 probes across 320, 390, 768, 1366 and 1920px widths. |
| 10. Low-bandwidth recovery | Verified local. Forced 503/timeout, repeated click and refresh preserved one invoice, manual order and reservation. Checkout reuses its exact provider action. |
| 11. Refresh and authentication | Partial. Saved record recovery, missing session and return route, logout and tenant switch passed. Mid-action role revocation remains outside the browser assertions. |
| 12. Tenant isolation | Partial. Two tenants and multiple roles exercised for invoice, context, cursor and workspace access. Browser reports, exports and every legacy search path remain open. |
| 13. Prior regressions | Verified local. General workspace tests, 453 combined integration and regression cases on fresh services, and 53 compiled smoke checks passed. The two initial interruption failures also passed separately after fixture corrections. |
| 14. Accessibility | Partial. Keyboard focus and tabs plus Axe on five sampled pages passed. Full keyboard workflow coverage, screen readers and zoom with assistive technology remain open. |
| 15. Product traversal | Partial. Main workflow routes and controls were inspected and sampled. Exhaustive execution of legacy dialogs, every control and error path remains open. |

## Open product scope

- Inbox assignment is represented by a durable customer case. Generic thread assignment and an explicit read/unread lifecycle require additional product work.
- The new scale case covers orders, appointments, customers and message-history pagination. It does not establish performance of all aggregate, export or long-history paths against production-scale traffic.
- An uninterrupted registration-to-fulfilled-order browser journey, cross-tenant exports from several roles, all legacy control interactions, manual screen-reader interpretation and assistive-technology testing require additional final evidence.
- Live Meta, Paystack, mail, hosted delivery and provider account verification belong to the later separately approved process. Actual service credentials or real business records were unnecessary for these tests.

Complete the inbox acceptance gap with tenant-aware conversation assignment and a recorded read state. Verify assigned and unassigned staff, reassignment, scoped lists and direct browser links. Then run a compiled registration-to-fulfillment journey, traverse every legacy control against its expected API and repeat the accessibility and cross-tenant report/export checks from the journey matrix.

## Evidence location

The Windows verification directory is `C:/fd5-c3bc63a/`. Start with `5162-static-status.log`, `final-regression.log`, `final-regression-repeat.log`, `5162-interruptions.log`, `47c5689-signup.log`, `47c5689-product-repeat.log`, `5162-product-test.log`, `5162-commerce-final.log`, `5162-browser.log`, `5162-workflow.log` and `5162-smoke.log`. These local transcripts are supplementary. The commands, exit codes, counts and decision above are tracked here for a new session.

## Completion assignment

The completion starts at `ed104ecc051e351e5c8f4287b4d44f8bf33e9b43`, equal to `origin/codex/batch-5-product`, and descends from approved Batch 4 source `98f0022acffa1af3b007e9a2e20f8bd3b1547224`. The tested application revision is `73efdd4a6be92bb38d66c3d80bb2be0c6fb7c13a`. The [completion register](completion.md) tracks each workstream. The [ownership contract](conversation-ownership.md) identifies which roles can assign and how read positions and duplicates behave. The existing `launch` checkout was preserved with 44 pre-existing changes.

### Executed completion evidence

| Command | Observed result |
| --- | --- |
| `pnpm install --frozen-lockfile --offline`, `pnpm db:generate`, `pnpm run build --force`, `pnpm run typecheck --force`, `pnpm run lint --force` | All exited 0. The first cold build used a fresh Git archive. The corrected revision used the same isolated archive with the tracked source delta and frozen dependencies. |
| `pnpm run test --force` | Exit 0 on the corrected revision. The earlier run exposed four incompatible old inbox summary assertions and an SSE event-list assertion. The summary input remains compatible and the shared contract test now includes the new event. |
| `pnpm db:migrate` and `pnpm exec prisma migrate status --schema prisma/schema.prisma` | Empty fixture and representative historical paths passed. With 40 total migrations, the exact old Batch 5 backup and independent restore both passed the inbox backfill. The seeded inbound and outbound identities were preserved. |
| `pg_dump --format=custom`, `createdb`, `pg_restore --exit-on-error`, and `psql -X -v ON_ERROR_STOP=1` on the independent restore | Exit 0 for each step. SQL verified the restored inbox count against the preserved inbound history for the historical customer. Files `batch4-preupgrade.sql` and `batch5-inbox-preupgrade.sql` describe the synthetic records. |
| `node apps/api/tests/fixtures/retail-signoff-browser.mjs` | Exit 0 twice with fresh fixtures on `f3a24a9`. The fixture checks signup, synthetic email, owner setup, catalogue variant, duplicate signed inquiry, exact quote and purchase, one provider checkout across a rapid duplicate click and reload, signed settlement, stock, preparation, pickup and delivered notification. The subsequent runtime diff affects customer directory paging. |
| `node apps/api/tests/fixtures/service-operations-browser.mjs` | Exit 0 on the compiled completion candidate. The added browser path exercised a capacity conflict and stale decision over the actual API, then cancelled the fresh hold and verified capacity release. |
| `node apps/api/tests/fixtures/batch-commerce-browser.mjs` | Exit 0. A settled standalone invoice accepted an owner-recorded GHS 5 outbound ledger entry with seller attestation and created zero additional checkout requests. |
| `node apps/api/tests/fixtures/product-workspace-browser.mjs` | Core assertions observed assignment across live sessions with Redis fan-out, separate reads after refresh, failed claim after role revocation, keyboard modal handling and downloads from two separate tenant contexts. Earlier runs exited 1 in the extended layout/audit stage, including a heading reported hidden. |
| `pnpm smoke:fixture` | Exit 0 on the corrected compiled application. |

The first complete regression campaign for the completion branch ran 32 assistant tests and 430 other selected cases. There were 461 passes and one failure. The new workflow pagination fixture omitted the required deadline on its seed rows. The implementation's tests use actual Fastify, PostgreSQL and Redis. The focused and full repeat commands follow the existing [verification procedure](#verification-procedure) with `tests/inbox-ownership.integration.test.ts` appended to `@suites`.

### Remaining acceptance boundaries

Recorded at the checkpoint before the completion work. The [final completion decision](#final-completion-decision) supersedes these items: the control traversal is complete, and manual screen-reader and native-zoom testing remain open.

- General inbox ownership, scoped report access and a checkout-to-fulfillment chain have positive local evidence. Service expiry, late deposit, staff availability and rescheduling have prior or repeated integration coverage. Complete browser exception coverage remains open.
- The browser tested a pending inbox claim after revocation. Additional in-flight approval and financial role-change browser paths remain open.
- The audit requires per-control expected behavior, real authorization and success/failure coverage for every enabled path. A DOM inventory is one part of that evidence. Complete legacy interaction traversal remains open.
- Windows Narrator was present as `C:/Windows/System32/Narrator.exe`. Chromium ran headless and the test harness captured no screen-reader output. Manual screen-reader tests and native 200% and 400% zoom tests remain open. The report records layout-width probes and automated Axe separately.
- Verification used synthetic mail, WhatsApp and payment transports and disposable local PostgreSQL/Redis. Live accounts, deployment and hosted assurance belong to separately approved Batch 6 work.

## Final completion decision

**Recommendation — LIMITED.** Tested SHA `cea2554` on `main`. It adds three fixes and one test check (rows marked `38fa6e6` and `cea2554` below) to the earlier candidate `2fc130c`, descends from approved Batch 4 `98f0022` and from the earlier remote tip `73efdd4`, and was pushed fast-forward only. The run on `2fc130c` is kept below as recorded. The [handoff](handoff.md) lists the commands, scope boundaries and next action.

### Final acceptance run on cea2554

Eighteen steps on a short-path archive of `cea2554` with fresh disposable PostgreSQL and Redis per step, on a machine with no other test suite running. Every step exited 0, as recorded in [evidence/cea2554/final-summary.txt](evidence/cea2554/final-summary.txt).

| # | Step | Result |
| --- | --- | --- |
| 1–5 | Frozen offline install, Prisma generation, cold build, typecheck, lint | 0 |
| 6 | Unit and route tests: API 991 passed, 218 database-gated skips; web 3 passed | 0 |
| 7 | Historical upgrade seed, migration status, assistant policy 32/32, 35 integration suites 431/431 | 0 |
| 8–14 | Seven browser journeys: retail sign-off twice, service operations, product workspace (now opens a customer profile), commerce, workflow, access change | 0 |
| 15 | Control audit, six actors (54 min): 1,060 probes. Observed 1,046 VERIFIED, 6 INTENTIONALLY DISABLED, 7 DISABLED WITHOUT REASON (covered by the existing triage), 1 NOT REPRODUCIBLE. That one, the bookings "Qualification questions" field, accepted input in a targeted /bookings rerun on the same archive (208 VERIFIED, 1 disabled) | 0 |
| 16 | Accessibility: 565 samples with 0 Axe findings, 0 overflow, 0 hidden headings; keyboard 9/9; resilience 10/10 (throttled first heading 12.9–20.1 s) | 0 |
| 17 | Smoke fixture, 53 checks | 0 |
| 18 | Backup, restore and migration status on the restored database | 0 |

Evidence: [controls.json](evidence/cea2554/controls.json), [controls-rerun.json](evidence/cea2554/controls-rerun.json), [a11y.json](evidence/cea2554/a11y.json). The [control register](controls.md) is regenerated from this run: 1,047 VERIFIED and 13 INTENTIONALLY DISABLED after triage, none untriaged.

### Earlier acceptance run on 2fc130c

Eighteen steps on a short-path archive of `2fc130c` with fresh disposable PostgreSQL and Redis per step. Exit codes as recorded in [evidence/final-summary.txt](evidence/final-summary.txt).

| # | Step | Exit |
| --- | --- | --- |
| 1 | Frozen offline install | 0 |
| 2 | Prisma client generation | 0 |
| 3 | Cold build of all packages | 0 |
| 4 | Typecheck | 0 |
| 5 | Lint | 0 |
| 6 | Unit and route tests: API 991 passed, 218 database-gated skips; web 3 passed | 0 |
| 7 | Historical upgrade seed, migration status, assistant policy 32/32, 35 integration suites 430/431 | 1 (one intermittent case; the file passed 35/35 three times on rerun) |
| 8 | Retail sign-off browser journey | 0 |
| 9 | Retail sign-off repeated on fresh services | 0 |
| 10 | Service operations browser journey | 0 |
| 11 | Product workspace browser journey | 0 |
| 12 | Commerce browser journey | 0 |
| 13 | Workflow browser journey | 0 |
| 14 | Access change browser journey | 0 |
| 15 | Control audit, six actors (58 min) | 0 (two anomalies re-verified in a targeted rerun) |
| 16 | Accessibility, keyboard and resilience pass | 1 (keyboard read-state step and throttled navigation; both passed in a targeted rerun) |
| 17 | Smoke fixture, 53 checks | 0 |
| 18 | Backup, restore and migration status on the restored database | 0 |

### Workstream results

Figures below are from the `2fc130c` run; the `cea2554` run above repeats every check without the intermittent failures.

| Workstream | Result | Evidence on the tested SHA |
| --- | --- | --- |
| A. Ownership and read state | Verified | `inbox-ownership.integration.test.ts` adds a serialized supervisor reassignment against an assignee release (200/409, revision 2, two history rows) and a demoted assignee reading as unassigned. `product-workspace-browser.mjs` checks per-reader unread counts through Mark read, reload and Mark unread on desktop and phone navigation. |
| B. Retail journey | Verified | `retail-signoff-browser.mjs` ran twice on fresh services: registration to fulfilled pickup, including the duplicate click and reload during checkout. Lost-response recovery for invoices and manual orders is in `product-workspace-browser.mjs`. |
| C. Exceptions, finance, auth, reports | Verified | `service-operations-browser.mjs` expires a deposit hold, releases capacity, and sends a late signed deposit to review with exactly one verified payment. `access-change-browser.mjs` covers six scenarios: refresh after expiry, role change, permission removed during checkout (403, no provider call), team deactivation, second-tab approval (409) and sign-out. Tenant-scoped CSV and report access are in `product-workspace-browser.mjs`. |
| D. Control audit | Verified | [Control register](controls.md): 1,074 probes for six actors over 119 route samples. Reviewed: 1,061 VERIFIED, 13 INTENTIONALLY DISABLED, none FAILED, BLOCKED or untriaged. Two observed anomalies (a focus timeout on a customer-profile order row and one "Add Thu hours" not found on reload) occurred while another disposable suite shared the machine; both controls verified in a targeted rerun on the same archive and in every earlier run. Machine-readable results: [evidence/controls.json](evidence/controls.json) and [evidence/controls-rerun.json](evidence/controls-rerun.json). |
| E. Accessibility | Automated checks verified; manual screen reader and native zoom not performed | Full pass: 565 page samples for six actors at 1366, 768, 390, 640 and 320 px with 0 Axe findings (WCAG 2.0–2.2 A/AA rules), 0 horizontal overflow and 0 hidden headings. Keyboard: 8 of 9 steps passed; the read-state step did not reach its target, and the throttled resilience run timed out on its first navigation. A targeted rerun on the same archive passed all 9 keyboard steps and all 10 resilience checks; the cause of the first failure was not established. [evidence/a11y.json](evidence/a11y.json), [evidence/a11y-rerun.json](evidence/a11y-rerun.json). |
| F. Scale and resilience | Verified locally | 480 orders, 360 appointments, 2,400 messages and 1,001 customers. Single local samples: overview 45.6 ms, thread 72.5 ms, report 29.5 ms, CSV 28.0 ms, concurrent search 39.9 ms; history walk 483 ms over 12 pages; Work Center 102 ms for 240 items; refresh median 15.7 ms (max 32.1 ms); 24 concurrent reads 381 ms. Throttled first heading 12.3–15.7 s. The a11y pass adds slow network (400 ms latency, 50 KB/s), a single read-state write per action, and back/forward history. |
| G. Security and regression | Verified, with one intermittent test | Cold install, generate, build, typecheck, lint and tests exited 0 (API 991 passed, 218 database-gated skips; web 3 passed). Assistant policy 32/32. The 35 integration suites passed 430 of 431: `whatsapp-media-echo` "deduplicates simultaneous receipt writes" got 503 for 3 of 8 simultaneous deliveries, the route's documented retryable response when a receipt transaction cannot start in time. The webhook code is unchanged since Batch 4. The same file then passed 35/35 three times on fresh services, and passed in both earlier runs of this branch. Seven browser fixtures (retail twice, service, workspace, commerce, workflow, access change), smoke (53 passed), migration status, and backup and restore (identical record counts, historical records preserved) all passed. Static checks: ancestry, clean `git diff --check`, no Prisma or lockfile change since the remote tip, no secrets (one `sk_live_` prefix check), no new `console.log`. Run log: [evidence/final-summary.txt](evidence/final-summary.txt). |
| H. Documentation | Complete | This section, the [completion register](completion.md), [control register](controls.md), [handoff](handoff.md), [G0 register](../g0/defects.md) and [milestones](../milestones.md). |

### Defects repaired during completion

| Defect | Found by | Repair |
| --- | --- | --- |
| Every customer profile crashed into the error boundary for owner, manager and operations. The API returns `{ customer, orders, payments }` and the page read a flat customer. Predates Batch 5. | Control audit route error | `useCustomerDetail` flattens the documented response |
| Seven controls replaced themselves with a confirmation or form and dropped keyboard focus to the page body: void payment, disconnect WhatsApp, reset replies, change payout, pause shop, close account, edit customer | Control audit (`replaced in place by <body>`) | Focus moves to the safe choice or first field and returns to the trigger on cancel |
| Removing a day's service hours deleted the focused button. Saving business hours or a service remounts its fields at the new revision (kept, so a concurrent edit shows), which also closed the section and dropped focus. Service and Work Center settings never announced a successful save. | Control audit | Focus moves to that day's Add button; open state and the saved announcement sit above the revision key and focus moves to the announcement; Work Center saves are announced in a status region |
| Service setup widened the bookings page past a 320 px viewport (a grid item's min-content and unwrapped hours rows) | Accessibility pass overflow check | `minmax(0, 1fr)` grid column and wrapping hours rows |
| Order board cards nested the card button inside a draggable button (Axe `nested-interactive`) | Axe | Wrapper keeps pointer and touch drag only; status changes by keyboard go through the order drawer |
| Hidden logo file input had no label (Axe `label`, critical); current-plan text failed contrast (Axe `color-contrast`) | Axe | Named and removed from the tab order; secondary text colour on the tinted card |
| On phones, the More button's unread dot was silent to screen readers, and the bar said "pending" where the sidebar said "needing attention" | Workspace browser journey | The More button and its sheet announce "N needing attention" |
| After sign-in the header said "Reconnecting" over a working realtime stream until the page was reloaded: the stream could report `connected` before the header mounted | Hands-on review on `main` | The hook keeps the shared stream's state and each caller starts from it (`38fa6e6`) |
| The seven return-focus flags above were never cleared, so leaving a tab and coming back pulled focus onto the old trigger | Code review | Each trigger clears its flag once it takes focus (`38fa6e6`) |
| Orders typed in by the shop said "Flowdesk is still asking the customer for a name, address and number", also after delivery, although delivery questions only go out on assistant-created orders | Hands-on review on `main` | The line needs a delivery question to have gone out (`deliveryAsks`) and an open order; otherwise it says no details were recorded (`38fa6e6`) |
| The customer-profile crash above was only caught by the hour-long control audit | Code review | `product-workspace-browser.mjs` opens a profile and waits for the customer's name as the heading (`cea2554`) |
| Test harness: one shared database for suites with incompatible upgrade chains; a same-second ownership race in the media test; access and service fixtures that dismissed confirmations or hung on teardown | Baseline regression | Separate `empty`, `upgrade` and `history` databases; back-dated ownership in tests; accepted dialogs and closed connections |

### Not verified, and why

- **Manual screen-reader testing** (NVDA, JAWS, VoiceOver, Narrator): not performed. Chromium ran headless with no assistive technology attached. This is a human-required item.
- **Native 200% and 400% browser zoom:** not performed. The 640 px and 320 px viewport checks are the CSS-pixel reflow equivalents of a 1280 px window at those zoom levels. They found no horizontal overflow and no hidden headings. They are not a substitute for native zoom with text resizing.
- **Batch 6:** live providers, hosting and production capacity. No production capacity or latency claim is made.
- **Intermittent under load on 2fc130c:** the simultaneous media-receipt test (retryable 503), the keyboard read-state step and the first throttled navigation each failed once in that full pass and passed on a targeted rerun. All three passed in the full `cea2554` run on a quiet machine. The read-state and navigation causes were never established, so a recurrence under load stays possible.

### Decision rationale

The code-level acceptance holds on the tested SHA. The journeys, control audit, automated accessibility, scale, regression, restore and security checks completed. Every defect they surfaced was repaired and re-verified. Three intermittent failures (one integration test, one keyboard step, one throttled navigation) occurred once each under load on `2fc130c` and did not recur in the full `cea2554` run; they stay disclosed, and the 503 behaviour is a designed retry, not lost work.

The recommendation is **LIMITED**, not PASS, because the acceptance contract names evidence that was not produced: manual screen-reader testing and native 200% and 400% zoom. These need a person. It is not BLOCKED, because nothing found is an open defect and the missing evidence is bounded and listed. Live providers, hosting and production capacity are Batch 6 and were not attempted.

**Process notes.** The first regression attempt stopped in 93 s because the historical seed reads approved schemas with `git archive` and the short-path archive had no `.git`; it was rerun with a read-only `GIT_DIR`. Editing the run script while it executed cut the first pass after the browser fixtures; the remaining steps ran on the same archive. Both are recorded in the run log.
