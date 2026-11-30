# Checkpoint: G6 checkins-reports-settings (30 Nov 2026)
## Build on MM/development (kind-checkins, academy-reports, account-export-closure)
Product: Parent Plus / Coach Plus. Branch `work/g6-g10`, parent `MM/development`, started at `a894daa`. Checkpoint status: Saved; Synced to MM/development at e9e5593; Verified only after a fresh session reads it back.
Skills used: anuman-operating-system, session-handover, writing-plans (ACCEPTANCE.md per slice), test-driven-development (tests first, shown failing; 8 mutations shown to fail tests), verification-before-completion. Cezar NOT run (not installed).

## Done (evidence)
| Slice | Built | Tests |
|---|---|---|
| G6a kind-checkins | fact-only draft after 3+ absences in a row, coach edits and approves, sent through the in-app thread; guard against predictions, deadlines, comparisons | tests/g6-rules.test.ts, tests/component/G6.interact.test.tsx |
| G6b academy-reports | monthly academy attendance report with definitions, previous/next month | same files |
| G6c account-export-closure | one dated JSON export of the academy's tables; closure request that deletes nothing and can be cancelled; `202611300075_account_closure.sql` applied to parentplus-dev (read back: 2 functions, RLS on, anon cannot execute) | tests/account-closure-candidate.test.ts (disposable DB) |
Founder test rows 91-93; trace now Built 38, Partly 14, Not built 2; workbooks in testing/workbooks/.

## Independent review (fresh agent, ran the tests)
HIGH: export ordered `attendance` by a missing `id` column (confirmed on parentplus-dev) - fixed, per-table order, test records the order. MEDIUM: report paging tie-break; check-in read an unordered 60-mark sample and ignored unmarked classes; academy name could trip the guard; guard missed wording - all fixed with new tests. LOW: UTC dates in message (fixed, uses academy timezone), key by academy (fixed). Not fixed: edited text is replaced on reload; the guard is client-side only (the database function checks length only); a child in several batches is judged on all batches together.

## Verification
tsc clean; unit 109 files, 1226 passed (+2 expected fail); component 20 files, 133 passed; full Playwright 408 passed, 1 skipped, 0 failed before the review fixes; 57 related specs (roster, monthly-report, attendance-patterns, parent-connections, auth, foundation) passed after them. NOT run: the whole Playwright suite after the review fixes, live preview, real file download, device.

## Traps
Add every new table a card reads to e2e/support/backend.ts (account_closure_requests added). Do not regenerate the test pack. `attendance` has no id column (key session_id, student_id).

## Next
G8 support-cases, G9 pilot-polish, G7 staff-roles, G10 coach-plus-restyle per BUILD_PLAN_PROTOTYPE_GAPS.md.

## Branch register (BRANCH_MANAGEMENT.md)
| Branch | Parent | Purpose / start | Tests before merge | Integration |
|---|---|---|---|---|
| `work/g6-g10` | `MM/development` | G6-G10 / `a894daa` | see Verification | **MERGED** by fast-forward, `MM/development` = `e9e5593` (read back: G6 commit contained, migration, workbooks and tests present). Post-merge CI: NOT checked. |


---

## Earlier parallel build (claude/modest-bardeen-kij990), merged as unwired alternatives
Product: Parent Plus / Coach Plus. Branch: `claude/modest-bardeen-kij990` (includes G1-G5 from `ccr-aa6f11ff-6xbrab`). Status: Saved locally and pushed; Verified only after a fresh session reads it back.
Skills used: anuman-operating-system, session-handover, writing-plans (ACCEPTANCE.md with options and Recommended), test-driven-development (tests first, shown failing for missing modules; 8 mutations each made a test fail), verification-before-completion (commands run, output read). Cezar NOT run (not installed).

## Done (evidence)
- Kind check-in (CK-01..05): `src/checkins/*`, card on Today after FollowupsCard in App.tsx. 2 absences in a row, fixed fact-only message, coach taps to open WhatsApp or share, dismiss per latest missed class on this device. The 3-absence alert card is unchanged.
- Reports (RP-01..05): `src/reports/{reportRules,reportService,data}.ts`, `ReportsCard.tsx` on the Support screen. Attendance, Enrolment, Collection, definitions, 40-row preview, CSV with formula neutralisation, cap 5000.
- Settings (ST-01..04): `src/settings/*`, `supabase/candidates/202611300075_account_requests.sql` (table account_requests, function request_account_action). Own-data JSON download; closure is a recorded request, nothing deleted.
- Docs: docs/product/checkins-reports-settings/{ACCEPTANCE.md,SCENARIOS.csv}, testing/workbooks/checkins-reports-settings.xlsx (PASS 19, NOT RUN 1), FOUNDER_TEST_SCRIPT rows 91-93, BACKLOG line, PROTOTYPE_TRACE (now Built 39, Partly 12, Not built 3; `npm run check:prototype` 0 problems).
- Verification: `npm run check` passed: vitest 113 files, 1242 passed (+2 expected fail); component 22 files, 134 passed; tsc clean. Commit 7079b85.

## NOT done / NOT run
- **Independent review of G6: NOT DONE.** The fresh reviewer agent failed with a weekly usage limit (resets 11:00 UTC). Review is pending; do not mark G6 final until a fresh agent runs the tests and attacks the SQL, CSV and wording.
- Migration 075 NOT applied to `parentplus-dev` (Supabase tools were disconnected after the restart). Apply after review, then record it in docs/engineering/DATABASE_CHANGES.md. Until then the closure and own-data request status call fails with a readable message.
- Playwright e2e NOT re-run; `e2e/support/backend.ts` now lists `/account_requests`. Live preview, device, real WhatsApp, web download NOT run.
- G8 support-cases (incl. report a problem), G9 pilot-polish, G7 staff-roles, G10 coach-plus-restyle: NOT started. G8 plan drafted in head only: support_cases table (category, urgency, summary, close only with outcome, owner-private, 100 open cap), plus a no-database "Report a problem" form that refuses emails, phone numbers and token-like text and adds app version (`src/version.ts` `diagnosticBuild`).
- Not merged into MM/development (this session's branch rule).

## Traps
- `scripts/build-test-pack.py` still re-quotes SCENARIOS.csv; do not regenerate the test pack.
- Component tests that import `src/deviceStorage` must mock it (`__DEV__` error otherwise).
- Fresh container needs `npm ci` first.

## Next (in order)
1. Resume the reviewer (or a fresh agent) for G6; fix findings with tests. 2. Apply 075 to parentplus-dev, record it. 3. G8, G9, G7 (validate workspace candidates 015-021 on a disposable DB first), G10, each with contract, tests first, scenarios, workbook, founder row, review, checkpoint.


## Update (same day, after merge of PR #67)
- Independent review DONE by a fresh agent (ran 29/29 node, 16/16 component tests, tsc clean). It found a real HIGH: the attendance read selected a column that does not exist; fixed with tests (commit 816b1f7) plus byte-order mark, 90-day wording, cancelled classes, own-data message. Remaining accepted limits are in ACCEPTANCE.md.
- Migration 075 APPLIED to parentplus-dev (30 Nov) and checked: RLS on, anon cannot execute, no direct insert.
- Not run: live preview walk (rows 91-93), Playwright after the fixes (CI will run it on the PR), device, real WhatsApp.
- Lesson: .gitignore ignores any `reports/` folder; new files there need `git add -f`. Fake clients do not check column names; check real schema.
