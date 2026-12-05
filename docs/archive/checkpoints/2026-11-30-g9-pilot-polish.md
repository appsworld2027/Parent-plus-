# Checkpoint: G9 pilot-polish slices 1 and 2, G7 and G10 contracts (30 Nov 2026)
Branch `ccr-063802b9-gii6mc`. Skills used: anuman-operating-system, session-handover, writing-plans (docs/archive/superpowers/plans/2026-11-30-g9-own-holidays.md, ACCEPTANCE with options), test-driven-development (tests failed first; mutations caught), verification-before-completion. Cezar NOT run.

## Done (evidence)
- Slice 1 own holidays: src/holidays/*, planner skip in RepeatClassesCard, candidate 077. Slice 2 visitor trial form: src/visitors/*, public page form, coach list with Call/WhatsApp, candidate 078. Docs: docs/product/pilot-polish/{ACCEPTANCE.md,SCENARIOS.csv}, testing/workbooks/pilot-polish.xlsx, founder rows 95 and 96, PROTOTYPE_TRACE updated.
- Independent review (fresh agent, ran tests, 7 mutations): Critical (list hid the newest requests after 100 rows), flooding window, missing unverified-coach test, whitespace names, phone-format bypass, date range, emoji cut: all fixed with tests; remaining known limits are in ACCEPTANCE (public-link flooding, no retention).
- 077 and 078 applied to parentplus-dev and recorded in DATABASE_CHANGES.md (RLS on, anon cannot select, anon can execute only submit_visitor_request, bad token returns false, 0 rows).
- G7 staff-roles and G10 restyle: contracts with findings and recommended paths only, NOT built (docs/product/staff-roles/ACCEPTANCE.md, docs/product/coach-plus-restyle/ACCEPTANCE.md).

## Not done / NOT run
Fee packs and plan versions, My Week for several academies, real voice capture (not built, reasons in ACCEPTANCE). Playwright e2e, live preview, device, fresh-clone `npm run check`, hosted anon/RLS behaviour from a real browser.

## Next
1. Fresh-clone `npm ci && npm run check`, then Playwright suite with PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium npx playwright test --trace off.
2. G10 option B (coachColors + migration in batches) and G7 option B step 1, each its own session-sized package.
3. Fee plan versions slice.

## Verification run (after all fixes, commit 80f0fc2)
`npx tsc --noEmit` clean; vitest node 119 files, 1288 passed (+2 expected fail); component 25 files, 162 passed. Playwright, `export:web/android` and fresh-clone `npm run check` NOT run.
