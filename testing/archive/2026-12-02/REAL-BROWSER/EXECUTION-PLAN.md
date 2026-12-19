# Vercel real-browser QA execution

- Date: 2 December 2026 (IST)
- Repository: `appsworld2027/Parent-plus-`
- Task branch: `qa/vercel-real-browser-tests-2026-12-02`
- Immediate parent: `main`
- Starting parent SHA: `301c3989cb9c5ccfa060766de6f3ecf4caf57625`
- Intended integration destination: `main`
- Target UI: `https://parent-plus-varcel.vercel.app/`
- Deployed Vercel commit: `301c3989cb9c5ccfa060766de6f3ecf4caf57625`
- Configured development Supabase project: `parentplus-dev` (`zcgcnycnanqkbdlwojln`).

## Purpose

Run Playwright's real Chromium browser against the founder-approved deployed Vercel bundle. Tests perform actual browser navigation, clicks, text entry and UI assertions.

## Backend boundary — important

The existing E2E support helper `e2e/support/backend.ts` intercepts all `*.supabase.co` HTTP requests and supplies fictional in-browser data. This hosted job therefore tests the real deployed UI bundle with browser interaction, but does **not** test real Supabase persistence or mutate `parentplus-dev`.

A separate authenticated integration pass against `parentplus-dev` remains required. It must use unique run-scoped fictional records and only clean up records created by that run.

## Changes in this task

1. Add `e2e/hosted-vercel-smoke.spec.ts`, which uses a per-file Playwright `baseURL` override to run selected real Chromium journeys against the deployed Vercel app. The existing `foundation` CI job runs this spec automatically; the workflow itself remains unchanged.
2. Document the founder-authorized Vercel functional-testing exception in `testing/test-pack/README.md`. Security/load tests remain local/disposable.
3. Correct the TILE-03 test fixture: the test expected one class but `readyClass:true` created a second class in the same 30-day window. The scenario now omits the default ready class for that single-class test. Product calculation code and expected assertion remain unchanged.

## Evidence required

- Hosted-browser GitHub Actions job result and artifact.
- Exact test totals, skips and failures.
- Screenshot/trace evidence for failures.
- Test source commit and Vercel deployment commit.
- Do not mark workbook scenarios PASS unless a specific scenario is mapped to the browser test and its evidence.

## Completion gate

Review PR diff and all CI jobs. Merge into `main` only after required checks complete and failures are investigated. Verify the merged PR, post-merge main commit and hosted-browser run. Preserve branch until the merge is verified; never delete it without founder authorization.

## Current limitation

This ChatGPT Chat browser side panel is read-only and cannot itself click or type into the user's selected Chrome tab. The hosted Vercel Playwright spec runs in the existing GitHub Actions browser job and has GPT-authored Playwright code operate real Chromium against the deployed application, retaining reproducible evidence. It is separate from manually controlling the founder's open Chrome window.

## Latest checkpoint — 2 December 2026

- Pull request: [#125](https://github.com/appsworld2027/Parent-plus-/pull/125), open against `main`.
- Current PR head: `3cfbb9088256bb567c4d1f666e5ea6814faef21d`.
- Current PR diff contains the hosted Vercel Playwright spec, the TILE-03 fixture correction, the founder-authorized testing instructions and this execution plan. The workflow file is unchanged.
- The new hosted spec contains four browser journeys: coach sign-in/dashboard, primary-tab click navigation, sign-in validation and Parent/Coach signup navigation.
- The GitHub integration returned no workflow runs or commit statuses for the PR head or its current PR test-merge commit at the latest check. Therefore the browser tests have **not yet been reported as executed**. Do not claim browser clicks passed until the hosted Playwright job supplies results and artifacts.
- This ChatGPT Chat browser panel is read-only. Direct interaction with the founder's selected Chrome tab is unavailable in this mode. The automated Playwright route is prepared; direct user-tab control requires an interactive browser-enabled session.

## Consolidation status (3 December 2026)
The preceding plan is historical. Do not use its legacy production URL for QA.
The four retained assertions run with fictional transport on a fresh loopback app:
`npx playwright test --config playwright.qa-local-surface.config.ts`.
This runner refuses an external base URL; real hosted QA uses the separate,
commit-bound nonproduction DEV workflow. The earlier attendance fixture change
is superseded by the development version.
