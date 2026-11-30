# Checkpoint: G1-G5 prototype gaps (30 Nov 2026)
Product: Parent Plus / Coach Plus. Branch: `ccr-aa6f11ff-6xbrab` (session branch; NOT yet merged into `MM/development`, see Next). Checkpoint status: Saved locally; Synced and Verified are filled in at the end of this file.
Skills used: anuman-operating-system, session-handover, writing-plans (per-package ACCEPTANCE.md with options and Recommended), test-driven-development (tests written first and shown failing; mutations shown to fail tests), verification-before-completion (commands run and output read). Cezar was NOT run (not installed).

## Done (evidence)
| Pkg | Slug | Built | Tests |
|---|---|---|---|
| G1 | trial-enrolment | propose a time, seat offer, family reply, enrol (student + contact + enrolment atomically); candidate `202611300070_trial_enrolment.sql` | tests/trial-enrolment*.test.ts, tests/component/TrialEnrolment.interact.test.tsx; e2e/trial-requests.spec.ts still 6/6 |
| G2 | repeating-classes | weekly planner with preview, skips holidays and duplicates and clock-change times; no database change | tests/repeating-classes.test.ts, tests/component/RepeatClassesCard.interact.test.tsx |
| G3 | makeup-classes | offer record (never changes attendance), family reply, done; candidate `202611300071_makeup_classes.sql` | tests/makeup-classes*.test.ts, tests/component/MakeupCard.interact.test.tsx |
| G4 | venue-reschedule-history | coach-only venue and rent note; reschedule trigger and history list; candidate `202611300072_venue_reschedule.sql` | tests/venue-reschedule*.test.ts, tests/component/VenueCards.interact.test.tsx |
Per package: ACCEPTANCE.md, SCENARIOS.csv, `testing/workbooks/<slug>.xlsx`, FOUNDER_TEST_SCRIPT rows 85-88, PROTOTYPE_TRACE rows (now Built 34, Partly 15, Not built 5).

## Independent review
G1 reviewed by a fresh agent: 2 HIGH state-leak defects (shared guardian and time inputs), wording gap, 5 smaller; all fixed with new tests. G1 fixes and G2-G4 reviewed by a second fresh agent (result recorded below).

## Traps and decisions
- Hosted database: the three candidates must be applied to `parentplus-dev` for the preview to work; the trial card reads new columns. Record in docs/engineering/DATABASE_CHANGES.md once applied.
- `scripts/build-test-pack.py` still re-quotes SCENARIOS.csv (not touched; do not regenerate the test pack before fixing it).
- Not covered: live preview run, real WhatsApp, device, in-app Parent view of make-ups.
- Part 1 of AGENTS.md applies: decisions taken as Recommended; none needed the founder.

## Next
1. Merge/push to `MM/development` (this session's branch rule limits pushes to `ccr-aa6f11ff-6xbrab`; needs one confirmation).
2. G5 parent-messages-followups, then G6, G8, G9, G7, G10 per BUILD_PLAN_PROTOTYPE_GAPS.md.


## Update: G5a and G5b (same day)
| Pkg | Slug | Built | Tests |
|---|---|---|---|
| G5a | followups | coach-only follow-up queue on the Today screen; closes only with a recorded outcome; `202611300073_followups.sql` | tests/followups*.test.ts, tests/component/FollowupsCard.interact.test.tsx |
| G5b | parent-messages | in-app thread per connected child (coach profile and Parent home), block and report, rate limits; `202611300074_parent_messages.sql` | tests/parent-messages*.test.ts, tests/component/MessageThread.interact.test.tsx, CoachThread.test.tsx |
Both independently reviewed by a fresh agent (no access hole found; weak owner-check test, report cap, double-block, ended-thread and wording fixes applied). All migrations 070-074 applied to `parentplus-dev` and recorded in docs/engineering/DATABASE_CHANGES.md. Founder test rows 85-90; trace now Built 36, Partly 15, Not built 3.

Verification (30 Nov, branch `ccr-aa6f11ff-6xbrab`): `tsc` clean; `npx vitest run` 107 files, 1213 passed (+2 expected fail); component run 19 files, 118 passed; full Playwright run 405 passed, 3 failed, then the 3 (roster-lifecycle) fixed and re-run 8/8. The whole Playwright suite was NOT re-run after the last fixture fix.

## Handover (SWITCH after G5; session had 250+ tool calls)
- NOT done: G6 checkins-reports-settings, G8 support-cases, G9 pilot-polish, G7 staff-roles, G10 coach-plus-restyle (see BUILD_PLAN_PROTOTYPE_GAPS.md).
- Known gap: a parent cannot read an ended thread (Parent app lists only active links); needs a parent-side history function. No push notifications for messages or follow-ups.
- Branch: work is on `ccr-aa6f11ff-6xbrab` only. Merge into `MM/development` needs the session's branch rule lifted (one confirmation); until then founder Excel links on MM/development do not exist.
- Trap: the e2e fixture backend (`e2e/support/backend.ts`) must list every new table a card reads, or the roster/Today screens show a second alert and strict-mode e2e checks fail.
- Trap: `scripts/build-test-pack.py` still re-quotes SCENARIOS.csv; do not regenerate the test pack.
- Handover status: Saved and pushed; Verified only after a fresh session reads it back.

## Branch integration register (BRANCH_MANAGEMENT.md, 30 Nov 2026)
| Branch | Parent | Purpose / start SHA | Tests before merge | Integration |
|---|---|---|---|---|
| `ccr-aa6f11ff-6xbrab` | `MM/development` | G1-G5 Coach Plus gaps / started at `50eb878` | After syncing `MM/development` into the branch: tsc clean; unit 107 files, 1213 passed (+2 expected fail); component 19 files, 118 passed; Playwright 408 passed, 1 skipped, 0 failed | **MERGED** by fast-forward, `MM/development` = `4623194` (read back: branch tip contained; contract, SQL and the six workbooks present). No conflicts. Founder authorised the merge in chat (option 1). |
No other branches were created. The reviewers' temporary worktree branch was deleted (it held no changes). Post-merge CI on `MM/development`: NOT checked (no GitHub Actions run read back in this session).
Handover status: Saved, Synced to `MM/development`. Verified only after a fresh session reads it back.
