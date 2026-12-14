# AI build loop: how an AI agent takes one bounded module assignment

Status: AI-drafted 13 Dec 2026, not separately approved (engineering lead role). Applies the founder's "How AI Org should develop this product" and "Simulate an AI engineering assignment" ([03 modular architecture](../../product/coach-v4plus/sources/03-modular-architecture-experience-engine.md) section 17, [04 32 logical modules](../../product/coach-v4plus/sources/04-32-logical-modules.md) section 9) to the rules in [AGENTS.md](../../../AGENTS.md). AGENTS.md wins where they differ. The orchestrator is the founder's Claude Code session; workers and reviewers are subagents (founder directive 13 Dec: no scheduled tasks).

## 1. The idea in one paragraph
One agent gets one module (or one task inside a module), the list of files it owns, the contracts it must keep, the modules that depend on it (it runs their tests), and the modules it must not touch. It writes tests first, changes only its files, proves its contracts still hold, and hands over evidence. A different agent reviews. This keeps parallel work safe, keeps token use small (the agent reads one module, not the app) and makes every change easy to check.

## 2. Brief template (the orchestrator fills this in for every assignment)
```
Assignment: <one sentence outcome>                         e.g. "Add resolveCurriculum to the Curriculum Engine"
Module: <number and name from MODULE-CONTRACTS.md>        e.g. 10 Course & Curriculum Engine
Wave and task: <BUILD-PLAN id>                            e.g. W2.11
Branch: v4plus/w<N>-<short>   Parent: v4plus/development @ <sha>   Destination: PR into the parent
Owned files (only these may change):
  src/<module>/...  tests/v4plus/...  docs/... (only the one authoritative doc for this change)
Contracts it must keep (from MODULE-CONTRACTS.md section 2, field 3):
  <exported names and signatures that consumers rely on>
Requirement IDs and acceptance rows: <IDs from 03-MODULE-SPECS.md> ; ACCEPTANCE.md section <n>
Dependent modules (compatibility checks; run their tests, do not edit them):
  <for module 10: Session Planning (11), Activity Library (12), Feedback (14), Public Profile (21), Creative (22), Experience (16-19)>
Unrelated modules (must not need changes; touching them fails the review):
  <for module 10: Fees (7), Identity & Access (29), Attendance (6)>
Shared files (one owner at a time; ask the orchestrator first): App.tsx, src/today/TodayTop.tsx
Tests to write first: <file names and what each proves>
Gate criteria: <the gate in 02-ROADMAP-WITH-GATES.md this task feeds>
Done when: tests named above PASS; npm run check PASS; boundary test PASS; PR open with evidence; reviewer assigned
Rules: fictional data only; no paid service; never edit e2e/acceptance/**, .github/**, .ai-org/**, CODEOWNERS; do not edit SESSION_STATE.md unless the brief says so
```
How to fill "Dependent" and "Unrelated": take field 4 (Consumers) of the module in [MODULE-CONTRACTS.md](MODULE-CONTRACTS.md) for dependent modules; any module that neither consumes nor is consumed by it is unrelated. `tests/v4plus/module-boundaries.test.ts` catches an import of another module's private file; after BUILD-PLAN W2.13 it also covers new module folders and V4 files. It does not prove the dependency list is complete, so the reviewer checks it against the diff.

## 3. The loop (each step names its evidence)
| Step | What the agent does | Evidence |
|---|---|---|
| 0 Pick | pick the next task from [REQUIREMENTS-REGISTER.csv](../../product/coach-v4plus/REQUIREMENTS-REGISTER.csv) where `status` is `To do` (or `Partial`) and `wave` is the current wave; the row gives module, BUILD-PLAN task, planned code and test paths (`new:`), acceptance row and performance note. The orchestrator puts those IDs in the brief | the IDs, quoted from the register |
| 1 Start | `git fetch`; branch from the named parent; record repo, branch, short SHA and assignment in one line; add the branch row to `docs/product/coach-build/BRANCH_REGISTER.md` (the orchestrator may do this) | the one-line record |
| 2 Read | this file's reading order (section 5), only the rows the task needs; the module's section in MODULE-CONTRACTS.md; every file it will edit, in full (AGENTS.md A10) | "Read:" list in the PR |
| 3 Plan | wave files are approved plans; do not re-plan. For a task not in BUILD-PLAN, write the plan with `superpowers:writing-plans` and record it in the PR | plan link or "BUILD-PLAN W*n*" |
| 4 Test first | write the failing tests: unit tests for rules, a **contract test** that imports only `index.ts`, DB tests (PGlite) for any table or function, component tests for UI. Run them and see them fail for the right reason (`superpowers:test-driven-development`) | failing output, quoted |
| 5 Build | smallest change inside the owned files; reuse existing code; no business rule in a hook or component; no clock or randomness in domain files | diff |
| 6 Compatibility | run the dependent modules' tests (`npx vitest run tests/v4plus` at least) and the boundary test; if a consumer breaks, change your module, not the consumer (unless the brief owns both) | pass counts |
| 7 Verify | `npm run check` (typecheck, unit, component, docs, v4 register, V4+ requirements register); a new engine adds its case to `tests/v4plus/perf-budget.test.ts` (ARCHITECTURE section 17); the Playwright spec named by the task (flag on, `testing/v4plus/e2e/`, from W2); `npm run check:docs` when docs changed (0 problems) | outputs read, statuses PASS/FAIL/BLOCKED/NOT APPLICABLE/NOT RUN with reasons |
| 8 Docs | update the register rows of the IDs in the brief **in the same PR as the code** (status, real paths replacing `new:`; `Done` only with an existing `src/` file and a passing test; `npm run check:v4plus-register` fails otherwise, and also fails a Done row when no named test file mentions the ID, or when the row's module does not list the ID in MODULE-CONTRACTS field 7. Limit: a mentioned ID is not proof of coverage, so the reviewer checks that the test really proves the acceptance criterion, as in section 4 item 2a); update the one authoritative doc for what changed (module contract, ACCEPTANCE, SCENARIOS.csv and the workbook via `python3 scripts/scenario-workbook.py coach-v4plus`, founder test row) | doc diff |
| 9 PR | push; open a PR into the parent (`gh api repos/appsworld2027/Parent-plus-/pulls ...`); body lists requirement IDs, tests, statuses, NOT RUN items, any prototype difference | PR number |
| 10 Review | a **fresh** agent that did not write the code reviews the whole diff against the acceptance rows and the brief's owned-file list; reports PASS/FAIL per item (AGENTS.md C6) | review result |
| 11 Fix | fix every FAIL test-first (regression test shown failing, then passing); second review if anything High was found | fix commits |
| 12 Merge and record | the orchestrator merges one PR at a time, re-runs `npm run check` on the parent, updates `docs/product/SESSION_STATE.md` (V4+ section) and the gate register, retires the branch by rename to `Delete/<name>` | merged SHA, SESSION_STATE line |
| 13 Handover | if the session must switch: handover into SESSION_STATE.md using `docs/session-handover/HANDOVER_TEMPLATE.md`, push, verify, paste prompt for the founder (BUILD-PLAN section 4) | pushed SHA |

**Gates**: a wave gate (G+0 … in [02-ROADMAP-WITH-GATES.md](../../product/coach-v4plus/02-ROADMAP-WITH-GATES.md)) passes only on evidence reviewed by a fresh session, recorded in SESSION_STATE.md.

**Stop rules**: stop and report (do not work around) when the task needs a file outside the owned list, a change to a protected path, real data, a paid service, or a hosted change not covered by AGENTS.md C2/C8. Everything else: decide, record in one line, continue (A5).

## 4. What a reviewer checks (copy into the review brief)
1. Only owned files changed; no unrelated module touched.
2. Every requirement ID in the brief has a test that fails without the change.
2a. The register rows for those IDs changed in this PR and are honest (Done only with real code and a passing test).
3. The contract test imports only `index.ts` and covers inputs, outputs, defaults and failure results.
4. Boundary test passes; no domain file reads Supabase, React, the clock or randomness.
5. Privacy: no child name, contact or count on any public or shared text; parent surfaces read only published or approved records (MODULE-CONTRACTS section 5.2).
6. Honest copy: no invented demand, ratings, seats, qualifications (PRD P3, P4).
7. Statuses in the PR are honest; NOT RUN items have reasons.

## 5. Reading order and document index (every V4+ document)
Read top to bottom; stop when you have what the task needs.
| # | Document | Path | Purpose | Kind |
|---|---|---|---|---|
| 1 | AGENTS.md | [AGENTS.md](../../../AGENTS.md) | the rules, authority order, founder directives | framework |
| 2 | SESSION_STATE | [docs/product/SESSION_STATE.md](../../product/SESSION_STATE.md) | live project record: V4+ section, roadmap strip, gates, branches, next action | state |
| 3 | Docs index | [docs/README.md](../../README.md) | which document to read for which task | index |
| 4 | V4+ start here | [docs/product/coach-v4plus/README.md](../../product/coach-v4plus/README.md) | the V4+ document set in one table | product index |
| 5 | PRD | [01-PRD.md](../../product/coach-v4plus/01-PRD.md) | problem, principles P1–P12, users, journey stages, scope, metrics | product |
| 6 | Roadmap with gates | [02-ROADMAP-WITH-GATES.md](../../product/coach-v4plus/02-ROADMAP-WITH-GATES.md) | phases P0–P5, branch tree, gate evidence | product |
| 7 | Module specs | [03-MODULE-SPECS.md](../../product/coach-v4plus/03-MODULE-SPECS.md) | 173 requirements with acceptance criteria and phase | feature |
| 8 | Expertise packs | [04-EXPERTISE-PACKS.md](../../product/coach-v4plus/04-EXPERTISE-PACKS.md) | pack schema, guards, safety, the twelve packs | feature |
| 9 | Decisions | [05-DECISIONS.md](../../product/coach-v4plus/05-DECISIONS.md) | provisional and founder decisions D-V4P-* | product |
| 10 | Architecture | [ARCHITECTURE.md](ARCHITECTURE.md) | layers, data model, algorithms, flag, experience engine, pipelines | architecture |
| 11 | Module map | [MODULE-MAP.md](MODULE-MAP.md) | 32 modules in one table each: owner, code, status | architecture |
| 12 | Module contracts | [MODULE-CONTRACTS.md](MODULE-CONTRACTS.md) | per module: scope, data, typed interface, consumers, code, tests, IDs, wave; events, RPCs, pipelines; lifecycle × card matrix | architecture |
| 13 | Build plan | [BUILD-PLAN.md](BUILD-PLAN.md) | waves W0–W6, tasks, owned files, tests | plan |
| 13a | Requirements register | [REQUIREMENTS-REGISTER.csv](../../product/coach-v4plus/REQUIREMENTS-REGISTER.csv) | the to-do list: status, module, wave, task and paths per requirement ID; pick tasks here | plan |
| 14 | This file | [AI-BUILD-LOOP.md](AI-BUILD-LOOP.md) | brief template, loop, review checklist, reading order | process |
| 15 | Prototype guide | [prototype/README.md](../../product/coach-v4plus/prototype/README.md) | how to open and check the V4+ prototype; publish-snapshot and validator rules; review history | prototype |
| 16 | Prototype | [coach-plus-prototype-v4plus.html](../../product/coach-v4plus/prototype/coach-plus-prototype-v4plus.html) | the W2/W3 UI and journey reference (Architecture lens per screen) | prototype |
| 17 | Founder sources | [sources/README.md](../../product/coach-v4plus/sources/README.md) | the founder's documents and concept boards, verbatim | sources |
| 18 | Source: modular architecture | [03-modular-architecture-experience-engine.md](../../product/coach-v4plus/sources/03-modular-architecture-experience-engine.md) | experience engine, layers, pipelines, data ownership | sources |
| 19 | Source: 32 modules | [04-32-logical-modules.md](../../product/coach-v4plus/sources/04-32-logical-modules.md) | module decomposition, Curriculum Engine, communication | sources |
| 20 | Acceptance | [ACCEPTANCE.md](../../product/coach-v4plus/ACCEPTANCE.md) | contract for the wave in progress | acceptance |
| 21 | Scenarios | [SCENARIOS.csv](../../product/coach-v4plus/SCENARIOS.csv) | scenario rows for the wave | scenarios |
| 22 | Workbook | [testing/workbooks/coach-v4plus.xlsx](../../../testing/workbooks/coach-v4plus.xlsx) | generated from SCENARIOS.csv by `scripts/scenario-workbook.py` | workbook |
| 23 | Founder test script | [FOUNDER_TEST_SCRIPT.md](../../product/FOUNDER_TEST_SCRIPT.md) | row 197 (`feature:coach-v4plus`): what the founder taps, expected result | founder test |
| 24 | Test vocabulary | [test-plans README](../../quality/test-plans/README.md) | scenario categories and status words | testing |
| 25 | Branch rules | [BRANCH_MANAGEMENT.md](../../../BRANCH_MANAGEMENT.md), [BRANCH_REGISTER.md](../../product/coach-build/BRANCH_REGISTER.md) | branch, merge, retire; register rows (lane L9) | process |
