# QA evidence index (the one place to start)

Rule: AGENTS.md A15. One report format, `scripts/qa_report.py`. Updated 18 Dec 2026.

## Current
| What | Where |
|---|---|
| **Latest consolidated report** (all runs 5 to 17 Dec, per scenario, screenshots, defects, parity) | `testing/reports/2026-12-18/QA_Report.html` and `QA_Report.xlsx` (htmlpreview: https://htmlpreview.github.io/?https://github.com/appsworld2027/Parent-plus-/blob/MM/development/testing/reports/2026-12-18/QA_Report.html) |
| Scenario pack (every scenario and lane result row) | `testing/test-pack/scenarios.csv` (lane results added by `scripts/qa_import_lanes.py`) |
| QA rulebook | `qa/ai-qa/README.md` |
| Single QA record, handovers, defect tables | `testing/QA_SESSION_STATE.md` |
| Defect and fix companion (triaged defects QA-DEF-6307..6442, proposed fixes, retest status) | `testing/qa-program/QA_PROGRAM_REPORT.xlsx` (built by `testing/qa-program/build_report.py`; companion only, not the QA report) |
| Fix proposals for the build orchestrator | `testing/2026-12-17/Q120-triage-w1b/FIX_PROPOSALS_FOR_P125.md` |
| QA program plan | `testing/qa-program/QA_MASTER_PLAN.md` and `testing/qa-program/wave0/` |
| Lane evidence, 16 to 17 Dec (V4 and V4+ program) | `testing/2026-12-16/Q*/` and `testing/2026-12-17/Q*/` (RESULTS.csv, DEFECT_DRAFTS.csv, evidence/) |
| V4 and V4+ browserless suites and registers | `testing/v4/`, `testing/v4plus/` |

## Archive (superseded; kept for history, not current status)
| Folder or file | Superseded by |
|---|---|
| `testing/reports/2026-12-05/`, `2026-12-06/` (incl. `Q30`, `round2`), `2026-12-07/` (incl. `round3`) | `testing/reports/2026-12-18/` (it contains these runs' results) |
| `testing/2026-12-01` to `2026-12-07` lane and round folders | the 18 Dec report; evidence kept for audit |
| `testing/qa-runs/`, `testing/qa-x5/`, `testing/preflight/`, `testing/support/` | `qa/ai-qa/README.md` process; history only |
| `testing/QA-BLOCKER-REGISTER.md`, `QA-BROWSERLESS-BLOCKER-REMEDIATION.md`, `QA-WORKBOOK-RECONCILIATION.md`, `SCENARIO-ID-RECONCILIATION.csv`, `FEATURE-SCOPE-CROSSWALK.csv`, `test-matrix.*`, `qa-scenarios.*`, `progress-by-feature.xlsx` | the scenario pack and the 18 Dec report |
| Live hosted-QA archive branches `qa/evidence-archive`, `qa/reports` | still written by CI; see the branch list in `docs/product/SESSION_STATE.md` before any retirement |

Nothing here is deleted. A superseded folder carries a `README_ARCHIVE.md` banner.

## Branch retirement list (18 Dec 2026; founder keeps only `main` and `MM/development`)
Nothing is deleted without the founder. Retire by rename to `Delete/<name>` (BRANCH_MANAGEMENT.md section 5) or delete on the founder's word.
| Branch | Status | Why |
|---|---|---|
| `ccr-864109a0-wy4gpp`, `qa/q61-orchestrator`, `claude/qa-6314-fee-plan`, `v4plus/w3-creative-4` | nothing unique (all patches already in MM/development) | safe to retire |
| `v4plus/development`, `docs/p125-handover-final`, `qa/q67-orchestrator`, `qa/q128-orchestrator` | merged into MM/development (#693, #674) | safe to retire |
| `v4plus/fb16-s4-ui`, `v4plus/fb16-s5-testfix` | stale (1,800 commits behind; the change no longer applies or is already in) | safe to retire |
| `qa/v4plus-w3-e2e-03-wip` | stale WIP (2,200 behind, conflicts); held spec work | retire after founder look |
| `docs/prototype-v5-gap-analysis` (PR #437) | 1,183 lines of v5 prototype docs not in MM | founder decides: merge or archive |
| `ci/qa-evidence-archive-cutover` (PR #436) | edits `.github/workflows/**` (founder-only) | founder decides |
| `qa/evidence-archive`, `qa/reports` | live CI evidence archives (322 and 336 commits) | keep until the workflow cutover (#436) is decided |
