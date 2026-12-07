# Wave 6: hardening, shared platform, hosted verification, readiness

Goal: turn "built on dev" into "ready for a founder-approved release".
Entry: waves 0 to 5 merged.
Founder gates: S3.2 payment gateway (paid, deferred), S5.2 support operations process, lawyer-reviewed parent-consent text before any real family (parked as DEBT-19; build never waits for it, launch does), `/approve` for release to `main`, leaked-password protection switch (DEBT-04), Firebase key for native push (DEBT-05).

## W6-T1 Account states and role matrix
Sub-features: S1.1, S1.2. Files: `src/auth/*`, `src/staff/rules.ts`; define account states (active, suspended, closing, closed) and enforce them in RLS and in the client.
Test first: PGlite tests for each state: suspended cannot write; closing can export only.

## W6-T2 Audit, retention, deletion
Sub-features: S4.1, S4.2, C11.2. Audit rows for voice approve and discard, fee edits, attendance corrections (exists), consent changes. Deletion job: closure request actually deletes or anonymises after the grace period; includes voice data and media. If `pg_cron` is missing, use a scheduled Edge Function.
Test first: `tests/account-closure-candidate.test.ts` additions: after grace period, student data is deleted or anonymised, fee records kept as required (record the retention rule decision in the checkpoint).

## W6-T3 Regression and acceptance runs
Run: `npm run check`, `npm run test:e2e`, `npm run qa:lab` (note which need Docker or hosted access and which are NOT RUN). C7.1 and C7.2 regression. `e2e/acceptance/**` is locked: run, never edit. Update scenario sheet counts (I-8: 454 of 2,374 PASS) honestly.
Done when: a results table (passed / failed / skipped / not run) is in the wave checkpoint.

## W6-T4 Minimal events and pilot measures
Sub-features: S2.2, S6.1. Define a versioned list of events (`voice_note_created`, `voice_draft_approved`, `parent_update_viewed`, `payment_confirmed`) with a small table or log; no child content in events. S6.2 outcome measures wait for pilot data.
Test first: events contain ids and timestamps only (test asserts no free text).

## W6-T5 Support operator screen
Sub-features: C11.3, S5.1, DEBT-11. Operator list of parent message reports with in review / resolved. Database side is live (`202612010001`).
Test first: only the enrolled operator sees the list.

## W6-T6 Hosted verification and readiness checklist
Do: with fictional data on `parentplus-dev`, run the founder test script (`docs/product/FOUNDER_TEST_SCRIPT.md`) and the voice flow end to end in a real browser (Claude in Chrome or built-in browser). `get_advisors` security and performance clean or findings recorded. Retire fictional accounts (DEBT-01) only after the last hosted run. Produce the readiness checklist (x/y ticked only with evidence; go or no-go) in `docs/product/checkpoints/<date>-coach-readiness.md`.
Done when: checklist exists; any No-Go item has an owner; founder is asked for `/approve` only if all gates are green.

## W6-T7 Real-family gate
Not code. Before any real family: lawyer-reviewed consent text in the parent invite, provider data terms confirmed, DEBT-02 and DEBT-04 closed, I-6 (emergency contact and authorised pick-up) decided. Record each as Done or Open in the readiness checklist.

## Wave 6 acceptance
Readiness checklist complete with evidence; status map regenerated; every branch used reconciled (MERGED / ALREADY INTEGRATED / BLOCKED); superseded handover files deleted after a fresh session verifies the final handover.
