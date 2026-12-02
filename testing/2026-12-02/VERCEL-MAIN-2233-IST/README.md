# Parent Plus — Vercel-first QA run

- Date: 2 December 2026 (IST)
- Run ID: `VERCEL-MAIN-2233-IST`
- Application URL: https://parent-plus-varcel.vercel.app/
- Vercel deployment: READY, production alias, branch `main`
- Deployed commit: `301c3989cb9c5ccfa060766de6f3ecf4caf57625`
- Supabase backend: `parentplus-dev` (`zcgcnycnanqkbdlwojln`), ACTIVE_HEALTHY
- Test instructions: current founder-approved `testing/test-pack/README.md` on `MM/development`
- Test report classification: partial preflight + CI evidence; not a full functional test run.

## Environment verification

The exact deployed source commit's `config/public-client.json` points to `https://zcgcnycnanqkbdlwojln.supabase.co`. Vercel deployment metadata identifies `parent-plus-varcel.vercel.app` as a production alias for `main` commit `301c3989...`. This is a production-target deployment URL connected to the development Supabase project. No production data was accessed or modified.

## Browser observation

The selected browser tab (ID `830113000`) returned a non-empty Coach Plus sign-in page with:
- Coach signup link: `/coach/signup`
- Parent signup link: `/parent/signup`
- Email and password fields
- Sign in, Create an account and Forgot password actions

The current Chat-mode browser connector is read-only. No click, typing, form submission, navigation or console inspection was performed. Therefore the sign-in Smoke case is BLOCKED pending an interactive browser session; signup and recovery routes remain NOT RUN.

## Supabase test-fixture preflight

Read-only queries against `parentplus-dev` found:
- 2 fictional coach accounts, 1 fictional parent account (verified emails)
- 2 fictional academies
- 4 fictional students
- 2 batches
- 4 enrolments
- 3 classes
- 2 attendance marks
- 1 active parent-child/coach link

Before fixture setup, those two fictional academies had no fee invoices, trial requests, family messages or support cases in the queried tables. Existing fixture credentials are not available in the repository or connector results. No password reset or Auth bypass was attempted. A small set of clearly labeled run-owned fictional fixtures was then inserted using the approved development database after schema, FK, check-constraint and trigger preflight. Created records: one overdue INR 2,500 fee invoice, one trial request, one in-app family message (no external message), one support case, one safety card with consent=false, one recorded observation and one recipient mapping. Exact IDs and cleanup rules are in `FIXTURE-REGISTER.csv`. No existing records were modified or deleted. No payment was recorded. Supplemental authenticated-role database checks then passed: the academy owner can read the seeded records, the linked parent can read its message/link, a second academy coach cannot read the first academy's records, and direct cross-academy invoice UPDATE is denied by database privileges. These are database authorization checks using simulated fictional-user claims, not live browser authentication tests; see `DATABASE-RLS-RESULTS.csv`.

## Automated CI evidence on the deployed commit

GitHub Actions run: [46902540011](https://github.com/appsworld2027/Parent-plus-/actions/runs/46902540011)
- Browserless report: 2,155/2,155 passed (type check 1, unit/in-memory database 1,717, component render 437).
- Workspace PostgreSQL transactions: 29/29 passed.
- Playwright: 458 total, 454 passed, 1 failed, 3 skipped.
- Foundation job failed at Playwright; later web/Android exports were not completed in this run.
- The failing E2E assertion is a fixture/expectation mismatch documented in issue [#122](https://github.com/appsworld2027/Parent-plus-/issues/122).

The Playwright tests use an in-page fictional backend fixture. These results are not evidence that the live Vercel app's Supabase-backed journeys passed.

## Result files

- `RUN-RESULTS.csv`: exact scenario-level results and blockers.
- `DEFECTS.md`: test harness finding and evidence.
- `Parent-Plus-QA-Run-2026-12-02.xlsx`: workbook summary and evidence register (committed in this dated folder; workbook SHA verified: `14960ccf9c9f88eb8ac0146e23b7bd27368bca7c`).

## Next action

Resume in an interactive browser session without changing the test safety rules. Sign in using a founder-provided verified fictional account or supported test-account provisioning. Then execute the complete Smoke → P0 → P1 → P2 suite in dependency-ordered user journeys. Create only run-owned fictional records in `parentplus-dev`, retain them until dependent tests finish, and clean up only those run-owned records after evidence is captured.
