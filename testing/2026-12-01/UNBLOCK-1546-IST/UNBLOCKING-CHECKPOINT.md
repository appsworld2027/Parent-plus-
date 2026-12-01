# Parent Plus QA unblocking checkpoint — 1 December 2026, 15:46 IST

## Scope and repository state

- Repository: `appsworld2027/Parent-plus-`
- Working branch: `MM/development`
- Parent/start commit verified before this checkpoint: `f372650e1f40336ff06aad7a8013823735f89d4f`
- No task branch was created. This checkpoint is committed directly to the authorised working branch.
- Test-pack instructions: `testing/test-pack/README.md`, blob `5fb86b1ca4bbb786efa80e6f84c0fa925fb8a02d`.
- Scenario inventory source: `testing/test-pack/scenarios.csv`, blob `9abac905b0aed609885a78633786255f76afa732`.
- Test data source: `testing/test-pack/test_data.csv`, blob `3809b9876b9c0c86b0264c25a691fae558ed5150`.

## Verified test inventory

The current master `scenarios.csv` contains 2,358 rows across 55 feature groups:
- Smoke: 55
- P0: 861
- P1: 1,249 (663 explicitly marked P1 plus 586 blank-priority rows treated as P1 per test-pack README)
- P2: 248
- The original 586 blank priority cells are not edited; the README explicitly instructs testers to treat them as P1.
- Test data: 2,750 rows across the 55 features
- Current tester status: all 2,358 rows are NOT RUN.

The prior QA note in commit `f372650` claims 2,760 cases (2,358 master plus 402 unmatched) and 69 workbooks. Those 402 additional cases and 69-workbook count were not independently reconciled in this recovery pass. The test-pack README states that each feature has a workbook and that the master CSVs contain the same Scenarios and Test_Data; the current CSV inventory has 55 feature groups. Do not add the 402 cases to the master denominator until their exact source workbooks and IDs are located and reconciled. The earlier 2,730 BLOCKED figure is not the current master CSV status.

## Mandatory test-pack safety rules

Testing must use only:
1. A local build with fake or disposable backends; or
2. The development project `parentplus-dev` (ref `zcgcnycnanqkbdlwojln`).

Never use production or APVerse. Use fictional data only. Do not send real messages, emails or WhatsApp communications; do not perform real payments; do not run security/load/100-request tests against a hosted service; do not make destructive changes to shared data; never commit secrets. Do not edit `e2e/acceptance/`, application code or expected results during test execution. PASS requires fresh evidence. The README requires local fixtures or a founder-provided verified test account when email confirmation is needed; `@example.test` does not receive mail.

## Environment checks completed

### Development Supabase

- `parentplus-dev` is `ACTIVE_HEALTHY`, PostgreSQL 17.
- Supabase migration list currently contains 45 entries.
- Three fictional `@example.test` users are present and email-verified.
- No passwords were available in repository instructions or the account metadata. No password reset, admin verification shortcut, or account mutation was attempted.
- The repository public client config points to `https://zcgcnycnanqkbdlwojln.supabase.co`.

### Vercel deployment alignment

- The user-supplied alias resolved to a READY preview for branch `ai/vitest-hook-timeout`, commit `8ef17c5791f81a703edb9d3e6cff5357c207bdb`.
- A newer READY preview exists for `MM/development`, commit `f372650e1f40336ff06aad7a8013823735f89d4f`: `https://parent-plus-varcel-git-mm-development-appsworld2027.vercel.app`.
- The current preview has no branch-specific Vercel environment-variable overrides; its source `config/public-client.json` points to `parentplus-dev`. It is a preview deployment, not the production target.
- Use the current `MM/development` preview for permitted non-destructive surface checks, not the older supplied preview.

### Existing test infrastructure

The repository already has:
- Vitest unit/database tests and React component tests.
- Playwright E2E tests using fictional in-page backend fixtures.
- A local Supabase runner for PostgreSQL 17, Auth, PostgREST, Storage and Mailpit.
- Six local Docker safety guard tests.
- A documented local runner command sequence in `docs/quality/LOCAL_SUPABASE_TESTING.md`.

The local Supabase runner is deliberately isolated: it requires Node 24, npm, a local Unix-socket Docker daemon, dedicated loopback ports and its own Docker project/network. Its current migration preflight asserts exactly 14 source migrations and copies only deployed 001–014. It therefore does not reproduce all 45 migrations currently listed on `parentplus-dev`; its documented service scenarios are a defined subset (Auth/email-link/recovery, roster, parent-child identity/approval, feedback visibility, isolation and private Storage), not full current-schema coverage.

## Automated CI execution completed

PR #91 ran the existing `.github/workflows/checks.yml` validation on head `7754fc9e8c50961dca63b8a99403877d0a85e680` (GitHub test merge commit `cb66e3d66816de560f0c634adb0ded22b274b4ae`). Workflow run `46627867319` completed successfully.

- Type check: 1/1 passed.
- Unit and in-memory database: 1,484/1,484 passed.
- Component render/interactions: 303/303 passed.
- Browserless total: 1,788/1,788 passed, 0 failed, 0 skipped.
- Isolated PostgreSQL workspace transactions: 29/29 passed.
- Playwright E2E: 418 passed, 3 skipped, 0 failed (421 total; 6.0 minutes).
- Web export: passed.
- Android export: passed.
- Additional PR workflows: Protected paths, Contract lock and AppsWorld AI Organization adapter all passed.
- Browserless report artifact: `browserless-test-report-1.zip`, artifact ID `15479280360`, SHA-256 `58370a0875fca75ec3cfa2fb77bef0f9de66c4a08a9f0116913464f8d958e8bf`, available from GitHub Actions for 14 days.
- Workspace log explicitly reports: `29/29 real PostgreSQL transaction cases passed. Fictional local data only; no Supabase provider acceptance implied.`

These are CI assertion results, not one-to-one PASS results for the 2,358 workbook scenarios. The Playwright job reports three skipped tests without identifying their names in the captured summary; they remain unverified. No workbook scenario status was changed to PASS based solely on suite totals.

PR #91 was merged into `MM/development` as `4c35bfc8579d3f3c29e700b3cb7c257cff94d2c8`. The temporary task branch's changes are integrated. `CI-SUITE-RESULTS.csv` and this folder's `README.md` were also committed to `MM/development`.

## Why manual/live execution is still blocked in this session

- The connected BrowserPair Chrome profile is visible, but browser tasks remained queued and did not provide an interactive page session.
- Opening Cloud Shell in a task-owned tab rendered only a loading shell/embedded frame that the available browser interaction could not inspect or operate. The pre-existing `spngmm` Cloud Shell tab could not be adopted because the interactive Browser JS capability is not exposed in this session.
- The container runtime cannot resolve `github.com`; it has no network route to clone the repository.
- Consequently no repository checkout, Node install, Docker daemon, or local test process was available to execute here.
- No individual workbook scenario was changed from NOT RUN. CI results have not yet been mapped one-to-one to original scenario IDs. No PASS/FAIL/BLOCKED status was fabricated for the workbook.

## Exact next execution sequence

On the existing authorised Linux Cloud Shell or another workspace with the repository checkout and local Docker socket:

```sh
git switch MM/development
git pull --ff-only origin MM/development
node --version
npm --version
docker context inspect
docker info
npm ci
npm run test:services:guards
npm run test:services
npm run check
npx playwright install chromium
npm run test:e2e
npm run test:workspace:postgres
npm run export:web
npm run export:android
```

Run commands in the documented order and retain their raw exit codes and generated sanitized reports. Do not point the local runner at remote Docker or a hosted production database. Then reconcile each automated suite to the applicable scenario IDs and test-data IDs; use the current MM preview only for safe, permitted UI checks. For account-dependent email journeys, use local Auth + Mailpit fixtures. For any remaining live dev-project acceptance requiring a verified account, request a founder-provided test credential rather than bypassing Auth.

## Current outcome

A five-sheet Excel evidence summary was generated as `Parent-Plus-QA-Unblocking-Report_2026-12-01.xlsx` for download. The available GitHub text-file action did not support binary upload; the machine-readable `CI-SUITE-RESULTS.csv` and Markdown evidence are committed, and the Excel upload to GitHub remains incomplete. This is an environment-recovery and CI evidence checkpoint, not a per-scenario test execution report. It records the actual inventory, safety constraints, verified development environment, deployment identity, infrastructure limits and exact next commands. No application code, test expectation, workflow, database row or test account was modified.
