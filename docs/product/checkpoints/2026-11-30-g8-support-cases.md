# Checkpoint: G6 review closed, G8 support cases built (30 Nov 2026)
Branch `ccr-063802b9-gii6mc` (merged from claude/modest-bardeen-kij990). Status: Saved; Synced when pushed; Verified only after a fresh session reads it back.
Skills used: anuman-operating-system, session-handover, writing-plans (ACCEPTANCE with options), test-driven-development (tests shown failing: support rules missing module; exact-2 check-in test failed before fix; sort mutation caught), verification-before-completion. Cezar NOT run.

## G6: independent review (fresh agent, ran tests) and fixes
- CRITICAL fixed: `.gitignore` line `reports/` hid `src/reports/*`; four G6 files were never committed and the original container is gone. Changed to `/reports/` and **rebuilt** reportRules.ts, data.ts, reportService.ts, ReportsCard.tsx from the existing tests (the original source was not recoverable; behaviour is defined by the tests, wording of the card may differ slightly from the first build). Clean-tree check: tsc clean.
- Fixed: check-in only when streak is exactly 2 (no overlap with the 3-absence alert); WhatsApp open failure is caught; phone lookup chunked by 100; export request failure is now reported; data card says it is the roster only. Added tests: overlap, SQL duplicate guard, denial reasons and no anon execute.
- Not fixed (recorded in ACCEPTANCE known limits): closure cannot be withdrawn; phone not tied to primary guardian; 45-day window.
- Results after fixes: vitest 115 files, 1258 passed (+2 expected fail); component 23 files, 143 passed; `npx tsc --noEmit` clean. Playwright e2e NOT run.
- Migration 075 applied to parentplus-dev (recorded in docs/engineering/DATABASE_CHANGES.md); verified RLS on, anon no select or execute, 0 rows.

## G8 support-cases: built, NOT independently reviewed, 076 NOT applied
src/support/{rules.ts,SupportCasesCard.tsx} on the Support screen; supabase/candidates/202611300076_support_cases.sql (validated on disposable DB, 5 tests); tests/support-cases*.test.ts, tests/component/SupportCasesCard.interact.test.tsx; docs/product/support-cases/{ACCEPTANCE.md,SCENARIOS.csv}; testing/workbooks/support-cases.xlsx (PASS 8, NOT RUN 1); founder row 94; BACKLOG; PROTOTYPE_TRACE now Built 41 / Partly 12 / Not built 1 (check:prototype 0 problems).

## Not done
G9 pilot-polish, G7 staff-roles (needs workspace candidates 015-021 validated on a disposable DB), G10 restyle: NOT started. Full `npm run check` and Playwright not re-run after the last edits beyond the figures above.

## Next (in order)
1. Fresh agent reviews G8 (rules, SQL 076, card, problem-text screening; the phone regex in checkProblemText has a redundant clause). Fix, then apply 076 to parentplus-dev and add a DATABASE_CHANGES row.
2. G9 slices (visitor trial form needs an anon-safe function with spam caps; custom holidays; fee plan versions; voice stays simulated), then G7, then G10, each with contract, tests first, scenarios, workbook, founder row, review.
3. Rebuild check: `git clone` the branch fresh and run `npm ci && npm run check`.
