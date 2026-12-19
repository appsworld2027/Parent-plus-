# Q20 lane B run log: Coach V5-V8 (6 Dec 2026)

Session: `Claude QA | Q20 | Coach V5-V8`, helper of Q18. Reports to Q18 only.

## Branch record
- Branch: `qa/q18-lane-b`
- Immediate parent: `ccr-864109a0-wy4gpp` (Q18 integration branch, PRs into `MM/development`)
- Starting SHA: `3b24000a`
- Purpose: lane B hands-on and browserless QA of Coach V5-V8 rows (1,644 rows of LANE_ROWS.csv lane=B)
- Intended destination: merge into `ccr-864109a0-wy4gpp` by Q18

## Target
- Product commit `605aba0f8dd605a63aef99edbc566c8ca751b9f1` (MM/development tip). Branch differs from it only in testing/ files (checked `git diff --stat 605aba0f HEAD`), so local vitest runs exercise the product code of that commit.
- Preview READY `dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa`: https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app
- Backend: Supabase Dev `parentplus-dev` (config/public-client.json). Production not touched.
- Browser: Playwright headless Chrome `/usr/bin/google-chrome --no-sandbox`, sizes 390x844 and 1280x800. Scripts in `scripts/`.

## Permissions (README 3)
Used: preview read, sign-up of own fictional accounts through the app, app-level writes with those accounts on parentplus-dev. Not available: `SUPABASE_DEV_QA_SECRET_KEY` (GitHub secret, not in sandbox), so cleanup is app-level only. Nothing asked of the founder.

## Accounts (fictional, run id q20r1)
- Coach owner `qa-q20-r1-coach@example.test` (academy `QA-q20r1-Academy`), signed up through the app 03:36 UTC; no email confirmation needed (DEBT-21).

## Timeline
- 03:34 UTC clone, branch `qa/q18-lane-b` from `ccr-864109a0-wy4gpp` @ 3b24000a; full vitest started (unit 2,956/2,956 pass in 7.6 min; component 790/790).
- 03:36 coach sign-up through the app (no confirmation needed), onboarding, S-03 quick start (double click) → attendance "0/3 marked".
- 03:40-03:58 screen and menu sweep at 390x844 (menu-phone.json, explore-phone.json, deep-phone.json) and 1280x800 (deep-desk.log). First push b34c7ebc at ~03:57.
- 04:00-04:40 fees: payment details (invalid/valid UPI), fee plan (invalid/valid), Dec invoices (double confirm), part payment, reversal, reconciliation; families: invite, parent sign-up, child, claim (wrong code refused), coach approve.
- ~04:45 **scope change from Q18**: lane is now B1 (420 rows, LANE_ROWS @ f413e615, merged). Moved rows not continued; S-03 result kept in results.csv only.
- 04:45-05:15 roster: search/archived chips, add student (empty, 100/101, negative age, guardian without name, Devanagari, duplicate name), pause/resume, leave one batch (empty, impossible, before start, future), archive/restore; fees: filters, overdue, re-create Dec, credit note (0, -100, over balance, no reason, valid), dispute, full UPI-method payment, nothing-due state.
- 05:00 V4_STRICT vitest over testing/v4: 873/880 unit+db (7 red, all outside B1: S-05/06, S-27, S-28), component 118/118.
- 05:20 pinned spec `e2e/qa-hosted/q20-coach-v5-v8.spec.ts` run against the preview with the run accounts: 5 passed (3 pinned defects fail as expected: QA-DEF-507, 2003, 2007, 2001; P02 UPI amount = balance passes). `q20-spec-run.txt`.

## Results (lane B1, 420 rows) - `results.csv`, also written to the pack tester columns
PASS 116 · FAIL 2 · NOT RUN 302 · BLOCKED 0. Rules: hands-on rows have screenshots named `<test_id>--<step>.png` or a Q20 feature-tagged screenshot cited in tester_evidence; browserless PASS only when every referenced test file passed in this run (testing/v4 files judged by the V4_STRICT run; S-traced rows use their S-xx spec's test files). S-13 browser leg (claim → approve) was done hands-on on the real backend.
Moved-out row kept: `coach-w4-business-SC-018` (S-03) PASS (now Q24's).

## Screens reviewed (REMARKS.csv, 6 categories each, 72 lines)
Students list; Add a student; Student detail (pause/leave/archive); Archived list and restore; Families list; Family detail (invite/approve); Parent "Connect your coach"; Fees tab; Fee plan and payment details; Invoice detail (receipts, reversal, credit, dispute); Monthly invoices and reconciliation; Today / Needs you.
Visited before the scope change, not remarked (moved to Q24/Q25): Menu root and its 21 entries, Workshops, My Class Page, My Week, Reports, Messages, Trials, Profile, Listing, Staff, Support and safety, Settings (screenshots Q20-SCR-*/Q20-EXP-menu-*).

## Timings, console and network
- Sign-in to Coach tabs: median 1.9 s, range 1.3-6.4 s over 23 sign-ins; one at 22 s (05:10, backend slow) during which a Rs 1,500 payment confirm stayed busy > 5 s but saved.
- Tab switch about 2.5 s to settled content; menu screens 2.5 s.
- Console errors: 1 (400 on /parent/signup resource during parent sign-up attempt with an existing account). No page errors.
- Network: failed requests only ERR_ABORTED caused by the scripts navigating mid-load (menu sweep with `page.goto`); twice the workspace showed "Your workspace could not be loaded … Reference PP-AIHB4O-1 / PP-HHQ4T7-1" after such an aborted reload under heavy local load (vitest running): classified environment, not filed; the error screen itself is honest (no false empty state).
- One-off: first valid UPI save showed "Not saved" while the server stored it (request aborted client-side); not reproduced in 2 retries; recorded as a remark only.

## Fixture transport
None. Every journey used the real preview and parentplus-dev.

## Leftover fictional data (parentplus-dev; app offers no delete for these)
- Auth users `qa-q20-r1-coach@example.test`, `qa-q20-r1-parent@example.test` (password is a fictional passphrase kept out of the repo).
- Academy `QA-q20r1-Academy` (e0e8a2bd-0b05-426b-9c5b-5c4d23371803): batch Pinch pots (5569dbc2…), 5 students (Ria Test ×2, Aarav Test, Kiara Test, रिया शाह Test), one class today 17:00, payment settings (UPI qa-q20b@okfictional), fee plan version Rs 1,500, Dec invoices (Ria with Rs 200 credit and open dispute, Aarav with a reversed receipt, Kiara paid Rs 1,500, रिया not invoiced), pause/resume rows, Kiara end date 2026-12-31, two parent invites (Kiara unused), approved parent link Ria.
- Family `QA-q20r1-Family` with child Ria Test.
- Note: `qa_cleanup_parent_plus_run` does not remove `academy_payment_settings` or `fee_plan_versions` (QA-DEF-301 still open), so a hosted cleanup will leave those two rows.

## npm run check
Passed (exit 0, `npm-check.log`): typecheck; vitest 289 files, 2,954 passed + 2 expected fail; component 108 files, 790 passed; check:docs; check:v4-register. Run after the pack and folder changes on this branch.

Used skills: verification-before-completion (all statuses from runs read in this session). Not used: writing-plans/TDD (QA only, no product code).
