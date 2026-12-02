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
