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
