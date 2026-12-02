# Defect and test-harness register

## QA-001 — TILE-03 Playwright fixture/expectation mismatch

- GitHub issue: [#122](https://github.com/appsworld2027/Parent-plus-/issues/122)
- Classification: test-harness defect; not confirmed as an application defect.
- Test: `e2e/coach-v3-topbar-today.spec.ts:78`
- Related feature scenario: `coach-v3-topbar-today-tiles-SC-010`
- Test data ID: none defined in the feature scenario for this E2E assertion.
- Fixture identifiers: default class `00000000-0000-0000-0000-000000000051`; additional class `00000000-0000-0000-0000-000000000077`; student `00000000-0000-0000-0000-000000000021`.
- Expected: `0 attended (0 late) · 1 absent · 0 excused · 1 class`.
- Actual from Playwright error context: `0 attended (0 late) · 1 absent · 0 excused · 2 classes`.
- Root cause: `backend(page,{academy:true,readyClass:true})` creates the default current-day class; the test adds a past class within the same 30-day attendance window. Both count in the UI.
- Resolution: make this fixture deterministic by disabling the default class for this test or moving it outside the attendance window. Keep product logic unchanged unless live data reproduces a product defect.
- Live Vercel status: NOT RUN; this failure is from Playwright's fictional in-page backend, not a live Vercel session.

## No confirmed live product defect in this run

The current Chat-mode browser interface is read-only. The live app could be observed but not clicked, typed into, or navigated. No interactive product behaviour was claimed as passed.
