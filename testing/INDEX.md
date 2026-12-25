# Testing folder index (the one place to start)

Rules: AGENTS.md A15 (one QA report format). Updated 19 Dec 2026. Layout rule: **test documents** live in `testing/` (plans, packs, registers, suites); **test results and evidence** live in `testing/results/`; superseded material lives in `testing/archive/`. Runnable tests stay where tools expect them: `tests/`, `e2e/`, `qa/`, `testing/v4/`, `testing/v4plus/`.

## Results and evidence (going forward put everything here)
| What | Where |
|---|---|
| **Latest consolidated QA report** (HTML + Excel, one row per scenario, screenshots, defects, parity) | `testing/results/reports/<date>/QA_Report.html` and `QA_Report.xlsx` (latest `2026-12-25`, V6 batch fourteen). Built by `python3 scripts/qa_report.py --date <date>` |
| **All results in one file, plus an index of every test file** | `testing/results/CONSOLIDATED_RESULTS.xlsx` (sheets: Reconciliation, All results, Scenario pack, Defects and findings, Document inventory, Document text). Rebuild: `python3 scripts/qa_consolidate.py` |
| Lane evidence, runs of 16 to 18 Dec (V4 and V4+ program, Gemini Q129-Q133) | `testing/results/<date>/Q<n>-<purpose>/` (RESULTS.csv, DEFECT_DRAFTS.csv, evidence/) |
| New lane (any AI tool) | write to `testing/results/<date>/Q<n>-<purpose>/RESULTS.csv`, then `python3 scripts/qa_import_lanes.py` and `python3 scripts/qa_report.py` |
| Hosted CI runs | the workflows still write `testing/<date>/<run>/` (workflow files are founder-only); move them into `testing/results/<date>/` afterwards |

## Test documents (stay in `testing/`)
| What | Where |
|---|---|
| QA rulebook | `qa/ai-qa/README.md` |
| Single QA record, handovers, defect tables | `testing/QA_SESSION_STATE.md` |
| Scenario pack and per-feature plain-language text | `testing/test-pack/` (`scenarios.csv`, `FEATURE_PM.csv`, `test_data.csv`) |
| Prototype parity | `testing/PROTOTYPE_PARITY.md` |
| Blocker register (used by hosted CI) | `testing/QA-BLOCKER-REGISTER.md` |
| QA program plan, defect and fix companion (QA-DEF-6307..6442) | `testing/qa-program/` (`QA_MASTER_PLAN.md`, `wave0/`, `QA_PROGRAM_REPORT.xlsx`) |
| Run requests and tool attribution | `testing/qa-runs/` |
| Feature workbooks | `testing/workbooks/` |
| V4 and V4+ browserless suites and registers | `testing/v4/`, `testing/v4plus/` |
| Support SQL fixtures for tests | `testing/support/` |
| Older scenario files still read by scripts | `testing/qa-scenarios.*`, `testing/test-matrix.*` |

## Archive (superseded; moved, never deleted, history kept)
`testing/archive/` holds: lane and round evidence of 1 to 7 Dec (`2026-12-01` ... `2026-12-07`), old reports (`archive/reports/2026-12-05..07`), `qa-x5`, `preflight`, and the old reconciliation, crosswalk and workbook notes. `testing/archive/MOVES.txt` lists every old path and its new path. Their results are all in `CONSOLIDATED_RESULTS.xlsx`. `Q264-onboarding-v2`: the scenario list and test harness of 21 Dec for Onboarding v2, replaced by V6 before anything was run.

## Branch retirement list (founder keeps only `main` and `MM/development`)
Nothing is deleted by AI. Safe to delete (already in main or stale): `ccr-864109a0-wy4gpp`, `claude/qa-6314-fee-plan`, `docs/p125-handover-final`, `qa/q128-orchestrator`, `qa/q18-branch-sweep`, `qa/q18-consolidation`, `qa/q18-index-branches`, `qa/q61-orchestrator`, `qa/q67-orchestrator`, `v4plus/development`, `v4plus/w3-creative-4`, `v4plus/fb16-s4-ui`, `v4plus/fb16-s5-testfix`, `qa/v4plus-w3-e2e-03-wip`. Keep for now: `qa/evidence-archive`, `qa/reports` (live CI archives), `ci/qa-evidence-archive-cutover` (#436), `docs/prototype-v5-gap-analysis` (#437, rename to `Delete/...`).
