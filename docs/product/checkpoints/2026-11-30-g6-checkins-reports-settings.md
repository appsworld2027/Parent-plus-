# Checkpoint: G6 checkins-reports-settings (30 Nov 2026)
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
