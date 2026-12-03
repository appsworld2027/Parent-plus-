# Browserless QA — BROWSERLESS-47063936514-2

- Completed: 2026-12-03 14:03:36 IST
- Tested branch: `MM/development`
- Harness commit: `e61b36df059137d8199812c56124ca12a11821c4`
- Deployed URL and commit: Not applicable (browserless)
- Canonical scenarios: 2358
- Features: 55
- Test-data rows: 2750
- Executed browserless checks: 2155
- Executed Playwright tests: 0
- Screenshots: 0 (not applicable)
- Hosted Auth mutation requests: 0

## Scenario status counts
- PASS: 78
- FAIL: 0
- BLOCKED: 0
- NOT RUN: 2280

## Actual browserless execution
| Suite | Total | Passed | Failed | Skipped |
|---|---:|---:|---:|---:|
| TypeScript | 1 | 1 | 0 | 0 |
| Unit and in-memory DB | 1717 | 1717 | 0 | 0 |
| Component rendering | 437 | 437 | 0 | 0 |
| **All** | **2155** | **2155** | **0** | **0** |

[Verified fresh run](https://github.com/appsworld2027/Parent-plus-/actions/runs/47063936514/job/144116829524) · [Raw runner artifact](https://github.com/appsworld2027/Parent-plus-/actions/runs/47063936514/artifacts/15699923295) · SHA-256 `746aea62aabf969cd07457d85cbf350f3ce3ad27ccf17bd4da5b4312ebdee2b9`.

## Limitations
- Browserless TypeScript, Vitest unit/in-memory database, and component render tests only. No Chromium, interactive browser, hosted Vercel journey, device validation, or real email was executed.
- The 78 canonical scenario passes have explicitly mapped browserless evidence; the remaining 2,280 rows are not run or lack sufficient direct evidence. All 2,155 executable checks are recorded separately.
- Fixture-backed and isolated database tests did not provision hosted Auth accounts or modify Supabase development or production data.
- Workbook reconciliation remains incomplete: 80 feature workbooks, 2,972 source scenarios, 2,358 canonical master scenarios. 679 workbook-only IDs and 65 master-only IDs remain to reconcile.

**Browserless regression gate: PASS. Full journey / launch readiness: NOT ESTABLISHED.**

Report: [index.html](./index.html) · [Excel](./TEST-RESULTS.xlsx) · [Scenario results](./SCENARIO-RESULTS.csv) · [Assertions](./ASSERTION-RESULTS.csv) · [Fixture plan](./FIXTURE-PLAN.csv)

The standard dashboard format was adapted to this browserless run without changing the original test results or rerunning tests. No application code or workflow was changed.
