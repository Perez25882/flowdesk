# Batch 5 completion register

The completion assignment started from `ed104ecc051e351e5c8f4287b4d44f8bf33e9b43` on `codex/batch-5-product`, which matched GitHub and descends from the approved Batch 4 runtime. The separate `launch` worktree was preserved untouched. The final state, tested SHA and decision are in the [acceptance report](report.md#final-completion-decision). The [handoff](handoff.md) is the entry point for a new session.

| Workstream | Dependency | Responsible | Final state | Acceptance evidence |
| --- | --- | --- | --- | --- |
| A. Conversation ownership and read state | Existing customer and message identities, authorised inbox roles | Engineering | Verified | Serialized supervisor reassignment against an assignee release; demoted assignee reads as unassigned; per-reader unread counts through Mark read and Mark unread on desktop and phone navigation |
| B. Uninterrupted retail | Compiled API and UI, synthetic providers | Engineering | Verified | Registration to fulfilled pickup ran twice on fresh services, including a duplicate click and a reload during checkout. Lost-response recovery for invoices and manual orders |
| C. Remaining journeys | Existing service, finance, auth and report contracts | Engineering | Verified | Expired deposit hold and late signed deposit go to review with one verified payment. Six access-change scenarios. Tenant-scoped reports, CSV and search |
| D. Reachable controls | Compiled UI by role and profile | Engineering | See report | [Control register](controls.md), generated from the machine-readable audit with the reviewed [triage](controls-triage.json) |
| E. Accessibility | Compiled UI, Axe, keyboard, assistive technology | Engineering, then a human tester | Automated and keyboard checks verified; manual screen reader and native zoom not performed | Axe at five widths for six actors, keyboard journeys. Human-required items are listed in the [report](report.md#not-verified-and-why) |
| F. Performance and resilience | Disposable PostgreSQL and Redis, scale fixture, browser | Engineering | Verified locally | 480 orders, 360 appointments, 2,400 messages, 1,001 customers; slow network, refresh, concurrency and history checks. No capacity claim |
| G. Security and regression | Final implementation and fresh services | Engineering | See report | Cold build, typecheck, lint, tests, full regression, browser fixtures, smoke, migration status, backup and restore, diff and secret scans on the tested SHA |
| H. Documentation and handoff | Executed evidence | Engineering | Complete | [Report](report.md), [handoff](handoff.md), [controls](controls.md), [G0 register](../g0/defects.md), [milestones](../milestones.md) |
