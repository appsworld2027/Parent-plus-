# Parent Plus — Vercel-first QA run

- Date: 2 December 2026 (IST)
- Run ID: `VERCEL-MAIN-2233-IST`
- Primary application URL: https://parent-plus-varcel.vercel.app/
- Vercel deployment: READY, production alias, branch `main`
- Deployed application commit: `301c3989cb9c5ccfa060766de6f3ecf4caf57625`
- Supabase backend: `parentplus-dev` (`zcgcnycnanqkbdlwojln`), ACTIVE_HEALTHY
- Test instructions: founder-approved `testing/test-pack/README.md` on `MM/development`
- Overall classification: substantial automated and database preflight evidence; complete workbook execution and live Supabase-authenticated journeys are still outstanding.

## Environment verification

The deployed source commit's `config/public-client.json` points to `https://zcgcnycnanqkbdlwojln.supabase.co`. Vercel metadata identifies `parent-plus-varcel.vercel.app` as the production alias for `main` commit `301c3989...`. This is a production-target deployment URL connected to the development Supabase project. No production data was accessed or modified.

## Browser observation and Vercel Playwright

The selected Chat-mode browser tab (ID `830113000`) was read-only. It showed a non-empty Coach Plus sign-in screen, coach/parent signup links, email/password inputs, Sign in, Create an account and Forgot password actions. Direct click/type and console inspection from this chat were unavailable.

To continue with actual browser interaction without using Work/Codex, a GitHub Actions Playwright workflow was added. It loads the deployed Vercel bundle in Chromium using the repository's fictional in-page backend transport; Supabase requests are intercepted and do not write to parentplus-dev.

- Vercel browser run: [46935134572](https://github.com/appsworld2027/Parent-plus-/actions/runs/46935134572)
- Result: **103 passed, 0 failed, 0 skipped**.
- Coverage includes coach authentication/onboarding, roster, classes, attendance, observations, trials, safety, announcements, parent workspace, parent quick signals/reactions/notifications, coach dashboard tiles and production feature-flag behaviour.
- This is deployed-frontend functional evidence using fictional backend responses, not proof of real Supabase persistence.

The production Parent Attendance feature is deliberately disabled by its acceptance contract. It is therefore NOT APPLICABLE as a visible feature on this production alias. The Vercel suite instead verifies that the feature stays hidden and its RPC is not called. The full flag-enabled feature spec remains in the local E2E suite.

## Supabase development fixtures and authorization checks

Read-only preflight confirmed the development project is healthy and contains fictional coach/parent, academy, child, batch, enrolment, class and attendance records. The test-pack's `coach01@example.test`, `coach02@example.test` and `parent01@example.test` accounts were not found in Supabase Auth. Three other fictional verified accounts exist, but their passwords are not available. No password reset, Auth bypass or direct auth.users mutation was attempted.

After schema, FK, check-constraint and trigger preflight, seven run-owned fictional records were inserted into parentplus-dev:
- One overdue INR 2,500 invoice (no payment recorded).
- One trial request with no real contact details.
- One in-app family message (no external message sent).
- One support case.
- One safety card with QA-only placeholders and consent=false.
- One recorded observation and its recipient mapping.

Exact IDs and cleanup rules: `FIXTURE-REGISTER.csv`. No existing rows were modified or deleted. Retain these records until their dependent journeys finish; then clean up only the listed run-owned IDs.

Supplemental database authorization/function checks: **10/10 passed** using simulated fictional authenticated-user claims and rollback-only transactions:
- Academy owner can read the seeded academy records.
- Linked parent can read its message and link.
- A second academy coach cannot read the first academy's invoice, trial, support, message or student.
- Direct cross-academy invoice UPDATE is denied by database privileges.
Six additional parent quick-signal checks passed: parent send/read, academy owner visibility, cross-academy coach denial, parent withdrawal, `get_parent_today_signals` returning the active signal, and class-row retention with a cleared signal after withdrawal. Temporary QA sessions and signals were rolled back; post-checks confirmed zero residual rows. See `DATABASE-RLS-RESULTS.csv`. These are DB authorization/function tests, not live browser authentication.

## Automated CI and local service harness

- Vercel browser E2E: 103/103 passed (run 46935134572).
- Prior browserless CI evidence on the deployed commit: 2,155/2,155 passed (type check, unit/in-memory database, component rendering).
- Prior isolated PostgreSQL workspace suite: 29/29 passed.
- Full current validation run on QA branch: queued/pending; includes local Playwright, browserless tests, workspace transactions and exports.
- Disposable local Supabase service workflow: **13/13 integration journeys passed; 10/10 safety/migration guards passed** (run 46935775736). Auth signup/recovery, coach roster, parent family/invite/approval/disconnect, feedback review and private Storage journeys passed. Containers and test data were removed after the run. The harness uses a pinned 14-migration core profile and explicitly excludes five later feature migrations; it is not a full replica of parentplus-dev, which had 49 applied migrations at the 2 Dec check. The migration inventory guard is strict and fails closed on any unreviewed change.
- Latest full repository validation on QA branch is still queued (run 46935775749); do not claim it passed until it completes.

## Defect and infrastructure findings

- `TILE-03` was a test fixture mismatch, not a confirmed product defect. The default class and explicit past class both fell inside the 30-day window. The fixture was corrected without changing application logic. Issue [#122](https://github.com/appsworld2027/Parent-plus-/issues/122); fix is in QA branch PR [#123](https://github.com/appsworld2027/Parent-plus-/pull/123), awaiting full validation and merge.
- The first local service-runner attempt exposed a timestamp regex mismatch. The migration profile now uses an explicit allowlist/exclusion list and regression guards; the latest service run is pending.

## Result files

- `RUN-RESULTS.csv`: exact scenario-level results, run-level E2E result and blockers.
- `DATABASE-RLS-RESULTS.csv`: supplemental database authorization evidence.
- `FIXTURE-REGISTER.csv`: seven run-owned fictional records and cleanup rules.
- `DEFECTS.md`: test-harness findings, corrections and non-defect feature-flag classification.
- `Parent-Plus-QA-Run-2026-12-02.xlsx`: dated Excel workbook and evidence register.

## Remaining work

1. Complete the queued full validation and disposable local Supabase service runs.
2. Provision verified fictional coach and parent accounts through supported Supabase Auth setup. Store credentials in approved GitHub Actions secrets; do not put passwords in chat or source.
3. Run Vercel-to-parentplus-dev authenticated user journeys in normal user order, using the seeded records and creating further run-owned fictional data only as needed.
4. Reconcile each of the 2,358 master scenarios and relevant feature workbooks to exact test/data IDs; preserve NOT RUN/BLOCKED where no direct evidence exists.
5. Complete Smoke → P0 → P1 → P2, publish the populated workbook, and clean up only run-owned fixture IDs after dependent scenarios finish.
