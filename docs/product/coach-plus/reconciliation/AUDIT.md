# Coach Plus baseline audit, remediation plan and governance

> **Baseline v2 addendum (30 Nov 2026):** the authority order changed after this audit, and tests, scenarios and the database were reviewed in depth: see [v2/README.md](v2/README.md). Step totals are now 7 / 43 / 4 (unwell notice, polite reminder, report-a-problem and little-to-show moved to Partly). New finding **DEF-B12** (from reading hosted definitions, not reproduced): a disconnected parent who still owns the family appears able to read old messages.
30 Nov 2026. Code: `MM/development` at `f09a898`, compared with `11f2e73` (87 commits, 514 files). Method: four parallel code-reading audits plus lead checks. No app test, Playwright run or export was executed locally (no installed packages; installs blocked). Hosted Supabase and Vercel were not inspected.

Detail: [feature matrix](FEATURE_RECONCILIATION.md), [tests and database](TEST_AND_DATABASE.md), [CI, branches and agent files](CI_AND_CONTEXT.md). This one set replaces the five reports and summary in the brief (consolidation allowed by section 13).

## Readiness: CONDITIONAL GO
- **Go:** work that does not touch the items below.
- **In an affected area, fix the defect first:** attendance assistant (and any further staff roles), parent messages, trials and enrolment, child cards, teaching path.

## Baseline
The founder's v3 file is byte-identical to the repository prototype (SHA-256 `fb35c038...`, added in `138b3ef`). The prototype was not revised after development started from it on 29 Nov. The risk is partial parity and leftover older documents. Pin: [BASELINE.json](../BASELINE.json).

## Alignment
| Measure | Built | Partly | Missing | Not checked |
|---|---|---|---|---|
| 54 journey steps | 11 | 39 | 4 | 0 |
| 50 other requirement IDs (lighter pass) | 28 | 12 | 7 | 3 |

The trace's own rows say 40 / 14 / 0 because it accepts narrower slice contracts. Neither figure is test or device evidence.

## Reuse
50 of the 54 steps have existing code to build on (built or partly built). This counts rows, not effort; no effort percentage is claimed. Nothing found justifies a rewrite or a destructive database change. Unwired duplicates: keep `ReportsCard` and `CheckinsCard` for reconciliation; the settings request card is weaker than the live one (retire later, keep `settings/deliver.ts` and the applied table).

## Priority defects (code reading; none reproduced by running the app)
| ID | Sev | Defect | Checked by lead |
|---|---|---|---|
| DEF-B1 | P0 | The attendance assistant can overwrite saved marks with no reason (against D-15). A test expects re-marking to work | Yes |
| DEF-B2 | P0 | Message reports are stored but no app user can read them, and no case or alert is made | Yes (hosted console process not checked) |
| DEF-B3 | P0 | The coach gets no inbox, unread mark or alert for parent messages | Entry point checked |
| DEF-A2 | P0 | The coach's teaching-path screen reads only device storage and can say parents see nothing when they do | No |
| DEF-A4, A11 | P0/P1 | A trial can be accepted and enrolled with no confirmed time or family confirmation; enrolling can duplicate a child | SQL read by two auditors |
| P-01 | P0 | App: no safety indicator on the batch or student list; assistants see no safety notes (by design) | No |
| DEF-B4, B5, B6 | P1 | Messaging survives leaving a batch; child cards lack another-child name check; unsent cancellation notices are lost on reload | No |
| DEF-A3, A5 to A9 | see matrix | Visitor requests dead-end; accepted trials can drop from view; My Week clash never fires; two holiday systems | No |

**Earlier findings on the app:** P-01 applies to lists only (the student page shows the note). P-02 does not apply (the app has no seat counts; capacity is missing). Trial accept without time applies. Coach-role info sheet and quick-start age defects are prototype-only. The 7-day queue tension applies (that it can fail to clear is inferred).

## Tests, CI and database
- Pushes to `MM/development` run only the GitLab mirror. App checks run on pull requests.
- `.ai-org/manifest.json` requires only `foundation`, which no longer runs typecheck or unit tests. QA lab pull-request runs pass even when probes fail; issue 43 shows a failing probe. (Branch protection settings not checked.)
- `prototype-visuals` still holds Coach geometry to the old design. The locked listing test requires the "Sport" label.
- 213 test files; 175 were only inventoried. Nine test unwired code. No test builds the whole applied database chain.
- Since `11f2e73`, database changes are candidate files only; no `DROP TABLE`, `DROP COLUMN` or `TRUNCATE` statement was found. Four filename-number collisions and seven applied entries without a matching file mean a replay by filename is unproven.
- Missing tests are listed in TEST_AND_DATABASE.md.

## Risks
| Risk | Sev | Mitigation |
|---|---|---|
| "Built" read as prototype parity | High | Matrix is the gap record; trace carries a notice |
| Green CI read as proof (direct pushes, QA lab, unwired tests) | High | Work through pull requests; remediation steps 6 and 7 |
| Old PRD or Coach/Tutor design followed by an agent | Medium | History notices, one baseline file, baseline test |
| Hosted database differs from repository replay | Medium | Compare the hosted schema before the next database change |
| Parent app regression | Low on this diff | No migration or function changed since `11f2e73`; parent suites run in CI |

## Corrected in this pass
Baseline manifest and test; agent entry points; history notices on four old documents; trace totals and stale crosswalk; gap table notice; founder test rows 97 to 99 marked "skip"; open conflicts logged; two false CI statements; open-issue updates; old product name on three coach strings. Not changed: tests' existing expectations, database, workflows, `.ai-org`, locked acceptance tests, merge-approval rules.

## Remediation order (each step: failing test first, own PR into `MM/development`)
1. DEF-B1: new additive function version so the assistant saves first marks only; change the test that expects overwrite; apply to `parentplus-dev` and record it.
2. DEF-B2, B3, B4: coach message inbox with unread mark and Today item; reports create a support case; end messaging with the enrolment.
3. Trials (DEF-A4, A5, A11): require a confirmed time and family reply, keep accepted rows visible, match existing children.
4. DEF-A2 and DEF-B5: load the server teaching path; add name and promise wording checks.
5. Safety indicator on lists (P-01); decide what an assistant must see; structured safety card.
6. Tests: split `prototype-visuals` so Parent keeps its old reference and Coach uses Coach Plus; full-chain database test; fix QA lab probe DB-16; fail the report script on zero tests.
7. Protected files, only through a pull request you ask for: run checks on `MM/development` pushes; require `browserless-report` and `workspace-concurrency`; check the AI-agent `startup_failure`; gate the two loop jobs on `UNATTENDED_AGENTS`; remove the old privacy gate in the manifest together with the adapter check; change the "Sport" locked test.
8. Remaining P1 rows in the matrix, then P2.

## Product governance
One file, `docs/product/coach-plus/BASELINE.json`, names the approved prototype and hash, precedence, reading order and the change steps (`onChange`). `tests/coach-plus-baseline.test.ts` fails when the prototype changes without a manifest update, a listed document disappears, an agent entry point stops pointing to it, an old document loses its history notice, or trace totals stop matching rows. It does not prove behaviour matches the prototype. Stable IDs are `CP-<phase>.<step>` and the requirement IDs. Superseded documents get a notice and are kept. No new approval step. It runs with the unit tests on pull requests.

## Founder decisions
None blocks the next step. D-30 (pilot set) is needed before real users. D-15 is already decided, so DEF-B1 is a fix.

## Not inspected
Hosted database, auth, advisors, Edge Function versions; Vercel preview; devices; AI-org repository and its reusable workflows; Actions variables and branch protection; private chats and other agents' memory; live artifacts, Notion, Drive; the `p0` branch diff; Project documents other than the 30 Nov audit checkpoint. The earlier 78-row inventory existed only in chat and was not reused.
