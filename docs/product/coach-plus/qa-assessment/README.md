# Coach Plus comprehensive product and QA assessment

Status: IN PROGRESS. Assessment branch only; no product runtime or Supabase changes made.

## Branch contract
- Repository: `appsworld2027/Parent-plus-`
- Parent/base branch: `MM/development`
- Parent starting commit: `40654e49e9eed68dd8a3ca2cd9b6ee23af348afe`
- Working branch: `ChatGPT/coach-plus-comprehensive-qa`
- Intended integration destination: `MM/development`
- Scope: product understanding, documentation/test alignment, scenario taxonomy, reusable QA framework, evidence-backed gap register and Excel report.
- No changes to `.github/workflows/**`, `.ai-org/**`, `CODEOWNERS`, or `e2e/acceptance/**`.
- No production use, real family/child data, real WhatsApp sends, paid model/API wiring, or destructive database actions.

## Product authority
1. Latest founder-approved Coach Plus Prototype v3 and explicit founder decisions.
2. Product requirements reconciled with the prototype.
3. Compatible business rules, architecture and technical specifications.
4. Existing implementation, tests and workflows.

The 19 Nov Coach/Tutor PRD and old Coach/Tutor visual prototype are historical for Coach Plus. A feature omitted from the prototype is not automatically obsolete: security, accessibility, reliability, infrastructure and data integrity remain required.

## Baseline recorded from MM/development
- Prototype: `docs/product/coach-plus/prototype/coach-plus-prototype.html`; 14 phases and 54 steps in `prototype/src/n4.journey.js`.
- Prototype trace: 7 Built, 43 Partly built, 4 Not built (whole-step parity).
- Prototype is a simulation: AI, voice, photo reading, QR, WhatsApp and payments must not be mistaken for live integrations.
- Test pack: 2,358 scenario rows, 2,750 fictional data rows, 55 feature identifiers, 54 distinct test-type labels; all 2,358 tester statuses are NOT RUN.
- 586 scenario rows have blank priority; 65 rows use two legacy feature identifiers.
- Existing test audit (30 Nov baseline v2): 125 unit test files read; 60 aligned, 32 partly aligned, 14 test unwired code, 19 not Coach product. Component/E2E/acceptance audits are static historic findings and must be revalidated against current HEAD before treating as current verdicts.
- Test pack generator overwrites generated per-feature TEST_DATA.csv without reading/merging existing manual data; it must not be run until preservation is fixed and proven.
- Supabase project `parentplus-dev` / `zcgcnycnanqkbdlwojln` is ACTIVE_HEALTHY, PostgreSQL 17.11. Current hosted migration inventory: 50 entries, latest `20261202062014`.
- Live Supabase advisor findings and caveats are in `GAP_REGISTER.csv`; no schema/data was changed.

## Workstreams
A. Product intelligence: read prototype HTML and source, baseline, decisions, requirements, trace, feature reconciliation, product research and founder journey evidence.
B. Engineering and data: Expo/React Native architecture, APIs, Supabase schema, migrations, functions, RLS, storage, Edge Functions, identity and multi-workspace boundaries.
C. Existing QA audit: unit, component, integration, deterministic/canonical runs, browser E2E, acceptance tests, QA lab, scripts, workflows, CSVs, Excel workbooks and fixture data.
D. QA framework: Superpowers-guided, tool-neutral testing lifecycle and evidence contract.
E. Coverage alignment: stable CP step IDs, canonical test types, missing scenarios, data and feature traceability.
F. Reporting: structured gap register, severity/impact/recommendation and Excel workbook.

## Superpowers process applied
Repository skill instructions were read for using-superpowers, brainstorming, writing-plans, test-driven-development, systematic-debugging and verification-before-completion. Use them as process controls:
- understand source and current implementation before design;
- define expected behaviour and tests before code fixes;
- reproduce and trace root cause before changing code;
- use the smallest fix and regression test;
- run complete relevant suites and inspect output before any pass/completion claim;
- independent review is distinct from self-review and must be marked pending if unavailable.

## Current safety boundaries
- Use fictional `@example.test` identities and generated records only.
- Browser flows must not send WhatsApp, SMS, email or push notifications to real recipients.
- Supabase hosted project is development only. Destructive, load, security-attack and concurrency stress tests must use local/disposable backends. Use hosted project only for read-only metadata or carefully controlled synthetic tests.
- Never expose service-role keys or secrets. Do not copy secrets into GitHub.
- Do not run the existing test-pack generator until its data-preservation bug is fixed and tested.
- RLS-disabled tables are not automatically exposed: direct privilege inspection found no anon/authenticated SELECT grants on the four affected `coach_private` tables. The advisor finding remains a critical hardening/configuration issue, but direct public read access was not demonstrated.
- The assessment branch must be integrated into its immediate parent `MM/development` through a PR and verified after merge. No branch deletion is authorized.

## Deliverables
- `QA_FRAMEWORK.md`: reusable AI-tool QA framework.
- `GAP_REGISTER.csv`: product parity, test system, engineering, database and workflow gaps.
- `QA_ASSESSMENT.xlsx`: founder-readable gap register and evidence workbook (to be generated and verified).
- Additional scenario mapping and test-data preservation improvements only after root-cause review and regression coverage.

## Completion gate
Do not report this task complete until:
1. every prototype step has a stable requirement/test mapping and an honest status;
2. existing test modules and scenarios are reconciled without losing valid coverage;
3. canonical test taxonomy and missing scenarios are present;
4. the QA framework defines backend, DB, API, browser, accessibility, performance, security, reliability and device testing;
5. the Excel gap register is generated, opened/read back, and its totals reconcile to source CSV;
6. applicable CI and local checks have fresh results;
7. PR is merged into `MM/development`, post-merge checks are verified, and the branch is reconciled as MERGED.

## Test-pack alignment finding
The current CP_TRACEABILITY.csv crosswalk shows 18 of 54 prototype steps whose named scenario slug or test-folder path is absent from the master test-pack feature registry. Some of these steps do have individual unit/component tests or feature-folder scenarios; this is specifically a master-pack/catalogue traceability gap, not a claim that no tests exist. Reconcile each missing slug before claiming complete scenario coverage.

## Current QA inventory reconciliation (2 Dec 2026)
- `SCENARIO_CATALOGUE.csv` indexes all 2,358 current master-pack scenarios by canonical type, explicit priority and prototype mapping. It preserves the original IDs and values; the source test-pack CSV is not overwritten.
- `SCENARIO_TYPE_MAPPING.csv` maps all 54 legacy labels into 20 canonical buckets; counts reconcile to 2,358.
- `FEATURE_SCOPE_CROSSWALK.csv` classifies all 55 feature groups: 40 have direct CP mapping, 2 retain legacy Coach Plus slugs for review, and 13 have no direct CP mapping. Those 13 may be Parent/shared/infrastructure features; do not delete them until their scope is explicitly classified.
- `CP_TRACEABILITY.csv` maps all 54 prototype steps. 18 steps have named scenario slugs/test-folder paths absent from the master feature registry; this is a registry/traceability gap, not proof that individual tests do not exist.
- `QA_ASSESSMENT.xls` is an Excel-compatible multi-sheet SpreadsheetML workbook. The CSV files alongside it remain the machine-readable source of truth.

## Current CI facts
- `.github/workflows/checks.yml` runs on pushes to `main` and `MM/development`, plus pull requests. It runs workspace PostgreSQL concurrency, baseline/prototype structural checks, browserless tests, Playwright E2E and web/Android exports.
- `qa-lab.yml` is deliberately report-only: both database and browser lab steps use `continue-on-error: true`; do not treat a green workflow as a required QA pass.
- `local-service-tests.yml` is manual-only and runs guarded local Supabase services; its guards reject hosted endpoints, remote Docker and exposed resources.
- `check-feature-docs` and `check-doc-links` are not required CI gates. The link checker currently exits zero even when it reports broken links.
- `test-report.mjs` currently ignores the Vitest process exit result and does not clear old JSON reports before reading them; this is recorded as a potential stale-report false-confidence defect.

## Current Supabase caveats
- The three public relations with RLS disabled are views with `security_invoker=true`; anon SELECT is false. They are not the four RLS-disabled private tables.
- Four `coach_private` tables have RLS disabled; current role metadata shows no anon/authenticated SELECT or INSERT grants. Direct client access was not demonstrated.
- Thirteen RLS-enabled tables have zero policies (six private, seven public) and no client SELECT/INSERT grants in the inspected metadata; classify intended backend-only access before changing.
- `scan-roster` has `verify_jwt=false` but its deployed handler performs explicit Bearer/Auth user and academy-owner checks. `clever-processor` is an untracked deployed duplicate of that bundle. `notify-batch` is a real push sender; never invoke it with real recipients during QA.

## Continuation checkpoint — 2 Dec 2026

Status: IN PROGRESS / integration BLOCKED. Draft PR [#121](https://github.com/appsworld2027/Parent-plus-/pull/121) targets `MM/development` only. Working branch head before this checkpoint: `8b9bedaede14f8d7f7b16168d387314ea6159e70`; parent observed at `ae528f2cc47930e5da74405240b9da3e67f0006d`; comparison reports 59 parent-only and 20 task-only commits, draft mergeable=false. No force push or branch deletion.

Changes: `scripts/build-test-pack.py` now plans all inputs before writes; retains all existing rows and IDs (including edited NOT RUN and historical evidence), appends distinct cases with unused identifiers, protects existing master execution results, rejects unknown features and duplicate IDs, removes fixture cap, and includes reconciled feature folders including canonical child-card and staff-roles. New regression suite `scripts/tests/test_build_test_pack.py` ran locally with Python/openpyxl: **6/6 PASS**. Synthetic single-feature workbook generated and reopened; second generation retained 54 scenario rows and 62 data rows including sentinel evidence; previous master result retained. This is not product feature-test evidence. Commits: f6f4c8b, e1c9b11, e1eb656, 8b9beda. Independent review pending.

No actual repository-wide regeneration or new product test was run. Current assessment tables remain dated baseline, not current head. No production, hosted database or protected files changed. GitHub content connector works, but this executor has no repository checkout and authenticated git clone unavailable (credential prompt disabled). Connected browser could not initialize because the originating browser context is absent. Do not run generator on stale assessment branch or treat draft PR as integrated. GitHub workflow lookup for head 8b9beda returned no workflow runs at time of checkpoint.

Next: use an authenticated checkout of Parent-plus-, fetch both branches, merge latest MM/development into task branch using ordinary Git and resolve any conflicts with preservation; verify complete current product folder inventory and old master IDs against source; assess exact missing/legacy rows; correct staff-roles trace; execute regression tests against full source; regenerate on disposable copy first; compare prior vs resulting rows and statuses, then regenerate canonical master and per-feature workbooks and refresh assessment/crosswalk from synchronized head. Run product checks and capture genuine scenario execution evidence, independently review, then ready PR #121 for merge only when complete. Verify merge SHA and post-merge checks on MM/development. Do not release to main. The earlier baseline count of 2,358 is NOT a current run result.
