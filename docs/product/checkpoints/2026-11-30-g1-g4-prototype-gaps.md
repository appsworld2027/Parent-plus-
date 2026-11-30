# Checkpoint: G1-G4 prototype gaps (30 Nov 2026)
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
