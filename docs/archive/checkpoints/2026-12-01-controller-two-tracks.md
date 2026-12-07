# Controller checkpoint, 1 Dec 2026: Track A (V3 nav and Today) and Track B (parent messages)
Status: Saved and pushed (branch ai/controller-register-1201). Not yet verified by a fresh session.

## Branch register (parent for all: MM/development, start 1b7df92)
| Branch | Purpose | PR | Reviewed | Tests | Status |
|---|---|---|---|---|---|
| ai/parent-messages-inbox | DEF-B2/B3/B4/B12 | #80 | independent fresh agent: approve with fixes, fixes applied ec2aa81 | npm run check green (1482 unit, 300 component); CI green except contract-lock (assertions changed on purpose, reviewed valid) | MERGED f9cf0a3 |
| ai/coach-v3-nav-today | V3 nav, Today, + overlap | none yet | independent review PENDING | check green; non-locked Playwright partly re-run; locked acceptance 36 FAIL (tab names) | IN PROGRESS: syncing MM/development, wiring inbox |
| main | - | - | - | - | untouched |
No branch deleted.

## Hosted database (parentplus-dev only), applied after a pre-change record
Applied: independent_support_triage_202612010001, parent_messages_inbox_202612010002 (both additive; details and verification in docs/archive/checkpoints/2026-12-01-track-b-parent-messages.md). Ledger coach_private.schema_migrations is stale since 17 Nov (objects from later candidates exist without rows): reconcile separately.
NOT RUN: real-login hosted behaviour test, preview walk.

## Blockers needing the founder
1. Locked acceptance tests (4 files, 36 tests) click tabs Feedback, Profile, Listing; V3 nav removes them. A human-requested contract PR must update those steps. Track A cannot merge into MM/development with them red.
2. No support operator enrolled: parent reports have a receipt but nobody can read them yet (who is the operator? plus a review screen).
3. Open conflicts K1-K5 undecided, untouched.
