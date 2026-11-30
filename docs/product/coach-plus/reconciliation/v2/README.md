# Baseline v2 deep review: what was checked, applied and left open
30 Nov 2026. Reviewed at commit bcce540. Five read-only agents; the lead checked samples and the items below. Self-review is not independent review.

## Reports
- [Unit tests](unit_tests.md): all 125 `tests/*.ts` read. 60 aligned, 32 partly, 19 not Coach product, 14 test unwired code, 0 wholly obsolete.
- [Screen and browser tests](ui_tests.md): component, e2e, locked acceptance, support and QA-lab files.
- [Scenarios](scenarios.md): 68 CSV files, 2,554 rows (non-core columns sampled).
- [Database](database.md): repo SQL and read-only catalog checks on parentplus-dev. Not every SQL file was read line by line.
- [Documents and workflows](docs_workflows.md): not exhaustive for long engineering documents.

## Applied
- Scenarios: no original row's expectation was changed or removed. 71 prototype targets are new `-V2` rows (NOT RUN) beside the originals; 94 more NOT RUN rows cover gaps; 20 rows for unwired code are NOT APPLICABLE with their earlier status noted. Nothing is newly marked PASS. This does not give full coverage of all 54 steps. (A first version overwrote rows and lost valid checks; independent review blocked it.)
- Step map: full-prototype parity, Built 7, Partly 43, Missing 4.
- Documents: authority, superseded AI choices, open conflicts K1-K5, slice-contract notices, founder test rows flagged.
- Scripts: the report fails when a suite runs no tests, qa:lab keeps database-lab failures, and the trace check can fail with `--strict`.
- Workflow and agent-manifest changes are **not in this change**: the protected-path guard refuses them in an AI-authored pull request. They are on branch `ai/coach-plus-ci-workflows`, BLOCKED until the founder chooses a route for protected files.

## Proposed scenario changes rejected
- coach-plus-week-fees-unwell-UN-02: presumes manual sending; conflicts with the 28 Nov reach-families direction (open)
- attendance-patterns-SC-001: would replace the 3-absence alert only because the prototype omits it
- attendance-patterns-SC-002: would replace the 3-absence alert only because the prototype omits it
- attendance-patterns-SC-003: would replace the 3-absence alert only because the prototype omits it
- attendance-patterns-SC-004: would replace the 3-absence alert only because the prototype omits it
- attendance-patterns-X-002: would replace the 3-absence alert only because the prototype omits it
- attendance-patterns-X-025: would replace the 3-absence alert only because the prototype omits it
- repeating-classes-SC-004: would drop the 12-week limit only because the prototype omits it
- repeating-classes-SC-005: would drop the 12-week limit only because the prototype omits it
- staff-roles-CP13.1-H: staff feature is owned by the live G7 step 2 session
- staff-roles-CP13.1-N: staff feature is owned by the live G7 step 2 session
- staff-roles-CP13.1-P: staff feature is owned by the live G7 step 2 session

Also left unchanged: safety-notes-SC-012 and cancel-reason-X-031 (the safety card is wired; the other claim was not verified).

## Automated tests: change with each rebuild, test first (not changed here)
They describe how the app behaves today. Rewriting them before the app changes would turn checks red or remove valid coverage.
| Area | Tests to change | Detail |
|---|---|---|
| Attendance assistant (D-15, fix first) | staff-assistant-database (L109 expects overwrite), StaffAssistant.interact | unit_tests, ui_tests |
| Trials and enrolment | trial-requests, trial-requests-candidate, trial-enrolment, trial-enrolment-candidate | unit_tests |
| Unwell notice | week-fees-unwell e2e (asserts the health reason), unwell-notice | ui_tests |
| Archive and roster | p5-database, roster-lifecycle, parent-database | unit_tests |
| Class run, sharing, cards, reports | classes-database, class-safety, class-share, child-card, monthly-report, my-week, class-media | unit_tests |
| Needs you and fees | needs-you, overdue-fees, overdue-rows, fee-reminders (check K2, K3 first) | unit_tests |
| Navigation, look | five tabs against today's seven; prototype-visuals still compares with the old Coach/Tutor mock | ui_tests (replacement plan) |
| Unwired code (14 unit files and some component files) | keep their unique cases when moving to the wired code | unit_tests, ui_tests |

Locked `e2e/acceptance/` tests were not changed. Several depend on the old tabs or "Sport"; they need a contract PR after K1-K3 are decided.

## Workflow proposals not applied
Gating the agent loop jobs (could affect `/approve`), removing the `legal-privacy` protected action, stopping the mirror from copying deletions, new branch-delete deny rules, and making QA lab fail pull requests while a probe is reported failing. See docs_workflows.md D5, D6 (second half), D8, D9, D11.
