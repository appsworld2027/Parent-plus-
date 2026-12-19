# Parent Plus — QA execution checkpoint

**Date:** 2 December 2026 (IST)  
**Primary UI:** https://parent-plus-varcel.vercel.app/  
**Repository:** `appsworld2027/Parent-plus-`  
**Deployment commit:** `301c3989cb9c5ccfa060766de6f3ecf4caf57625` (`main`)  
**Backend:** Supabase `parentplus-dev` (`zcgcnycnanqkbdlwojln`)  
**Execution status:** IN PROGRESS — browser journey execution not completed in this Chat-mode session.

## 1. Deployment and selected browser tab

Vercel reports the alias `parent-plus-varcel.vercel.app` as READY, target `production`, branch `main`, commit `301c3989cb9c5ccfa060766de6f3ecf4caf57625`. The repository's `config/public-client.json` points to the development Supabase project `zcgcnycnanqkbdlwojln`.

The selected browser tab was read successfully. The root page title is `Coach Plus`; the rendered page includes Coach sign-in fields, Show password, Sign in, Create an account, Forgot password, and links to Coach signup and Parent signup. This is an entry-screen observation only. This Chat-mode browser context is read-only; no click, typing, navigation, authentication or browser form submission was possible. Do not treat any signed-in journey as tested.

## 2. Supabase Dev preflight

Project `parentplus-dev` is `ACTIVE_HEALTHY`, PostgreSQL 17.11. Read-only inspection found:
- 7 academies
- 11 students
- 8 student contacts
- 8 batches
- 9 enrolments
- 5 class sessions
- 3 attendance rows
- 6 observations
- 3 fee invoices
- 3 parent families
- 3 family children
- 3 parent-coach links
- 3 verified fictional Auth accounts (two coach personas and one parent persona)

Two fictional academies already contain student, batch and enrolment records. Existing dev data also contains non-test/founder-owned records; these were not modified. No new rows were inserted, updated or deleted in this preflight. Passwords were not retrieved or reset.

### Referential-integrity checks

Seven read-only orphan checks returned zero rows:
- students → academies
- enrolments → students/batches within academy
- class sessions → batches within academy
- attendance → sessions/students/batches within academy
- fee invoices → enrolments within academy
- observation recipients → observations/students within academy
- parent-coach links → academies/auth users

This is a selected referential-integrity check, not a full database audit or an RLS authorization test.

## 3. Vercel runtime baseline

- No Vercel runtime error clusters reported for the last 24 hours.
- No warning/error/fatal runtime log records returned for the deployment in the last 30 minutes.
- Absence of runtime logs does not establish that all routes or user journeys work.

## 4. GitHub Actions for the deployed commit

Workflow run: [46902540011](https://github.com/appsworld2027/Parent-plus-/actions/runs/46902540011)

| Suite | Total | Passed | Failed | Skipped | Result |
|---|---:|---:|---:|---:|---|
| Type check | 1 | 1 | 0 | 0 | PASS |
| Unit + in-memory database | 1,717 | 1,717 | 0 | 0 | PASS |
| Component render | 437 | 437 | 0 | 0 | PASS |
| Browserless total | 2,155 | 2,155 | 0 | 0 | PASS |
| PostgreSQL workspace transactions | 29 | 29 | 0 | 0 | PASS |
| Playwright E2E | 458 | 454 | 1 | 3 | FAIL / INVESTIGATING |
| GitLab mirror | 1 | 1 | 0 | 0 | PASS |

Playwright run artifact: [browser-failure-evidence](https://github.com/appsworld2027/Parent-plus-/actions/runs/46902540011/artifacts/15617041544), artifact ID `15617041544`.

A rerun of the failed foundation job was requested, but the workflow remained queued at checkpoint time. No rerun result is claimed.

## 5. Investigated Playwright failure

Tracked in [Issue #124](https://github.com/appsworld2027/Parent-plus-/issues/124).

- Test: `TILE-03 Attendance tile: real figure with source rule`
- Related founder acceptance step: `docs/product/FOUNDER_TEST_SCRIPT.md`, row 170.
- Master CSV: no direct matching `test_id` found; preserve `TILE-03 / founder row 170` as trace reference until inventory reconciliation.
- Expected: `0 attended (0 late) · 1 absent · 0 excused · 1 class`
- Actual error-context snapshot: `0 attended (0 late) · 1 absent · 0 excused · 2 classes`
- Fixture session IDs: absent-mark session `00000000-0000-0000-0000-000000000077`; student `00000000-0000-0000-0000-000000000021`; extra base session `00000000-0000-0000-0000-000000000051`.

The E2E helper creates a default `readyClass` at today's 10:30Z, which falls inside the last-30-day window, then adds another past session. The app metric counts both non-cancelled sessions, so the actual `2 classes` matches the current code. This is a probable fixture/expectation mismatch, not a confirmed application defect. Do not change application logic just to satisfy the stale fixture expectation. Rerun result remains pending.

## 6. Scenario inventory and workbook status

Current `testing/test-pack/scenarios.csv` contains 2,358 scenarios across 55 features:
- Smoke: 55
- P0: 861
- P1: 1,249 (663 explicit P1 + 586 blank priority treated as P1 per README)
- P2: 248
- `test_data.csv`: 2,750 synthetic data rows

No scenario status was changed in this checkpoint. Aggregate CI results are not mapped one-to-one to scenario IDs and must not be used to mark workbook cases PASS. Scenario-level workbook statuses remain NOT RUN until their own steps are executed and evidenced.

## 7. Founder-approved execution policy

Use the founder-designated Vercel URL as the primary functional UI and Supabase `parentplus-dev` for fictional test data. Follow natural end-user dependency order and prepare/retain run-labelled fictional records for downstream flows. Use Playwright, Vitest, component tests and database checks alongside the Vercel journey. Do not use real child/parent data or send real communications/payments. Security and load testing stay on local/disposable targets. Do not edit locked acceptance tests or expected results during execution.

## 8. Exact next actions

1. Re-establish an interactive browser session that permits clicks and typing; this Chat-mode browser session is read-only.
2. Use the existing verified fictional Coach and Parent accounts through their approved sign-in mechanism; do not reset/bypass Auth or disclose credentials in repository files.
3. Complete Coach owner journey first: sign-in → academy/workspace → roster/students/guardians → batches/classes/schedule → attendance → observations/feedback → fees → staff/settings/lifecycle.
4. Complete Parent journey: sign-in → family/children → academy/coach connection → class/attendance → reviewed feedback/media → messages/notifications → account controls.
5. Prepare run-labelled data ahead of dependent tests; record every created record ID and delete only records explicitly created for this run after dependent cases finish.
6. Execute Smoke, P0, P1, P2 in order; map exact scenario IDs and data IDs to evidence.
7. Resolve/retest Issue #124; identify all three skipped Playwright tests.
8. Publish dated Excel workbook, defect register, test-data register and evidence to the testing folder. Keep scenario statuses honest.

## 9. Current result

- Environment and data preflight: PASS for the checks listed above.
- Browser entry page: observed loaded; no interaction test performed.
- Automated CI: browserless and PostgreSQL suites pass; Playwright has one probable test-fixture mismatch and three skipped tests.
- Authenticated Vercel end-to-end journeys: NOT RUN in this session due read-only browser capability and unavailable test-account credentials.
- Launch certification: NOT ESTABLISHED.

No application source, production data, dev database row, account password or test expectation was changed.
