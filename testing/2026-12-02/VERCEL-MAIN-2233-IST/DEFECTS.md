# Defect and test-infrastructure register

## QA-001 — TILE-03 Playwright fixture/expectation mismatch

- GitHub issue: [#122](https://github.com/appsworld2027/Parent-plus-/issues/122)
- Classification: test-harness defect; no application defect confirmed.
- Test: `e2e/coach-v3-topbar-today.spec.ts`
- Related feature scenario: `coach-v3-topbar-today-tiles-SC-010`
- Test data ID: none defined for this E2E assertion.
- Fixture identifiers: default class `00000000-0000-0000-0000-000000000051`; additional class `00000000-0000-0000-0000-000000000077`; student `00000000-0000-0000-0000-000000000021`.
- Original expected: one past class in the 30-day attendance window.
- Original actual: two classes, because `readyClass:true` added a default current-day class in addition to the explicit past class.
- Resolution: the test fixture now removes only the default class for the one-past-class case. Product logic and expected result are unchanged.
- Evidence: Vercel Chromium browser suite run [46935134572](https://github.com/appsworld2027/Parent-plus-/actions/runs/46935134572) passed 103/103 tests, including TILE-03.
- State: **FIXED IN QA BRANCH; awaiting PR #123 full validation and merge.**

## QA-002 — Disposable local Supabase migration profile guard

- Classification: test-infrastructure issue; not an application defect.
- The runner is a defined 14-migration core profile, while the current repository contains 19 migration files and parentplus-dev has 49 applied migrations.
- The original runner's migration discovery did not correctly handle the later 14-digit timestamped filenames.
- Resolution in progress: explicit 14-migration core allowlist, five explicit exclusions, fail-closed inventory validation, and regression tests for missing/unknown migrations and timestamp formats.
- Earlier guard run: 9/10 checks passed; the filename-pattern regression exposed the 14-digit timestamp issue. The pattern has been widened to support the reviewed 8–10 digit suffix after `2026`.
- Latest disposable service workflow rerun is pending. No remote Supabase service or production database was used by this local Docker job.

## QA-003 — Parent attendance visibility in production

- Classification: expected feature-flag behaviour; **NOT A DEFECT**.
- Product acceptance contract: parent attendance is disabled in production builds and enabled only in the approved non-production feature-flag environment.
- The initial live Vercel suite included the flag-enabled parent-attendance spec against the production alias; that scope was invalid.
- Resolution: Vercel production suite now checks that the attendance UI remains hidden and the attendance RPC is not called. The full flag-enabled feature spec remains in the local E2E suite.
- Evidence: Vercel browser suite run [46935134572](https://github.com/appsworld2027/Parent-plus-/actions/runs/46935134572), 103/103 passed, including `PA-PROD-01`.
- State: production flag contract verified in the Vercel browser suite.

## No confirmed application defect

The selected Chat-mode browser tab is read-only, so direct clicking and typing from this chat were unavailable. However, GitHub Actions Playwright did interact with the deployed Vercel frontend in Chromium using the repository's fictional in-page backend transport. Those tests verify frontend journeys, not live Supabase persistence. Database authorization checks were separately run against parentplus-dev with simulated fictional authenticated-user claims; see `DATABASE-RLS-RESULTS.csv`.
