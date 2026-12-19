# Lane Q74 (journey-v4plus-owner-w1b): Academy owner, V4+ journeys J-AO-4, J-AO-5, J-AO-6, J-AO-8

Build: MM/development cfd8cd030dc38ff88bfa138f47cc0dc0e3fc36a0, preview dpl_2CTuvjZBKF6sTHaSFGkNpK1BaeCe, backend parentplus-dev. Run 17 Dec 2026. Accounts: qa-q74-owner (academy owner, 4 classes, 19 children), qa-q74-parenta (connected to child Meera). The 7 founder seed accounts were not used. No SQL writes.

## Result (RESULTS.csv, 36 rows): PASS 13, FAIL 13, BLOCKED 10 (backend), NOT RUN 0
11 draft defects (DEFECT_DRAFTS.csv): no S1 or S2; five S3, six S4. No privacy leak found (parent sees only own child; another child's name refused; scenarios private to the owner).

## What ran
- J-AO-4: owner sign-up and onboarding, V4+ Today on by default (PASS), Feedback studio on the preview (QA-DEF-6307 does not reproduce on this build), per-child draft, cross-child name refusal, explicit review gate, parent receives only Meera's text, owner approval of the parent link. FAILs: dead end after Review before sharing, duplicate forms, test wording, Quick start partial failure and no recovery, stale Today card, missing RPC list_pending_changes, parent setup sheet over form.
- J-AO-5: simulator, boundaries (25 inputs), fee comparison, save, double tap, real fees untouched, RLS. FAILs: silent clamping and Rs 0, stale error, copy.
- J-AO-6 and J-AO-8: NOT executed. The backend auth service stopped answering (health check 40 s timeout four times, SQL connection timeout) after the money walk, for about 15 minutes. Rows are BLOCKED(backend), not PASS.

## Honest limits
- Backend latency was erratic the whole run (some calls 10 to 15 s), likely shared load from parallel lanes; D01 timings should be re-checked on a quiet backend.
- Not covered: staff invite and staff access, growth page publish/unpublish, enquiry inbox, page stats, persona/consent/theme reset, 7.05 after a weekly class, Use/Delete scenario, 360 and 1280 px spot checks, keyboard focus and contrast, Hindi copy. J5-06 and J5-10 are single observations (no second re-run). J5-02 data values were written before running but typed from the plan, not an acceptance doc.
- Test data left in place (no cleanup): owner academy with 4 classes, 19 children (4 named LatProbe0-3 from a latency probe), 2 saved scenarios, one class on 18 Dec, one shared feedback for Meera.
- Evidence: evidence/ screenshots; scripts/ (no password stored; read from the pool file at run time).
