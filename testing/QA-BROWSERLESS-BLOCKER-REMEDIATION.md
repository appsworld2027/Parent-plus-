# Browserless / headless QA blocker remediation — 3 December 2026

## Objective

Remove technical dependencies that prevent repeatable browserless, headless-screen and service-level QA. Keep the three evidence classes separate:

1. **Browserless**: unit, component, contract, database/RLS, fixture, concurrency, recovery and performance tests without a rendered browser.
2. **Headless screen-based**: Playwright against the exact approved non-production Vercel preview. This still renders the app in Chromium, but requires no human-operated browser session.
3. **Manual screen-based**: founder/QA exploratory testing. This is supplementary, not a prerequisite for CI automation.

No production deployment/data, real child data, real outbound messages, live payments or hosted load testing.

## Verified baseline

- Target branch: `MM/development`.
- Development Supabase: `parentplus-dev` (`zcgcnycnanqkbdlwojln`).
- Exact preview validation and SHA equality are implemented in `.github/workflows/qa-hosted-headless.yml`.
- Headless report run [47053160898](https://github.com/appsworld2027/Parent-plus-/actions/runs/47053160898) completed its job successfully. Its report records 10 PASS, 1,815 BLOCKED and 533 NOT RUN; this is not broad feature acceptance.
- Coach and Parent disposable Auth sign-in/account-lifecycle proof run [47053160900](https://github.com/appsworld2027/Parent-plus-/actions/runs/47053160900) passed.
- Core validation run [47053160897](https://github.com/appsworld2027/Parent-plus-/actions/runs/47053160897) passed foundation, browserless report and Postgres workspace-concurrency jobs.
- The browserless report workflow in `.github/workflows/checks.yml` is already triggered on pushes to both `main` and `MM/development`.
- The test-pack README authorizes fictional data in dev, run-owned fixtures, verified accounts, RLS through the app, and cleanup limited to the current run.
- Issues [#135](https://github.com/appsworld2027/Parent-plus-/issues/135) and [#136](https://github.com/appsworld2027/Parent-plus-/issues/136) track scenario reconciliation and write-enabled hosted journeys. [#129](https://github.com/appsworld2027/Parent-plus-/issues/129) tracks six exploratory UI failures.

## Accountability register

| ID | Blocker | Owner | Current disposition | Evidence / remaining action |
|---|---|---|---|---|
| QA-01 | Fictional Coach, Parent and Staff accounts | AI Tool | **PARTLY RESOLVED** | Coach and Parent verified sign-in plus disposable Auth lifecycle passed in run #47053160900. Staff account lifecycle is not yet evidenced. Provision Staff only when role journeys need it. |
| QA-02 | Secure development-only Supabase admin access | Founder (authorization) + AI Tool (configuration) | **SUFFICIENT FOR CURRENT CI; VERIFY SECRET BOUNDARY** | Existing hosted Auth workflow successfully used configured CI credentials. Do not request or print secret values. Confirm least-privilege service credential is scoped to dev and available only to trusted GitHub Actions; browser code must never receive it. No additional founder secret handoff is currently justified. |
| QA-03 | Relational test data and fixtures | AI Tool | **PARTLY RESOLVED** | Scenario/test-data sources and a run-scoped cleanup RPC exist. A full relational fixture lifecycle is not yet proven. Implement deterministic fixture creation, ID manifest, dependency retention and unconditional cleanup in #136. |
| QA-04 | Authenticated user journeys | AI Tool | **PARTLY RESOLVED** | Coach/Parent sign-in is proven; current hosted suite is largely read-only. Implement write-enabled Coach onboarding → academy → batch → student → schedule/attendance, then Parent invite/link/fee/feedback flows using normal UI and RLS in #136. |
| QA-05 | Trigger testing on CI/CD deployments | AI Tool | **PARTLY RESOLVED** | Push to `MM/development` starts hosted QA and waits for Vercel's exact-commit deployment status. Verify failed/absent deployments fail closed; ensure no stale deployment is accepted. |
| QA-06 | Test exact deployed code version | AI Tool | **RESOLVED FOR CURRENT HEADLESS WORKFLOW** | Workflow checks branch, checkout SHA, Vercel deployed SHA, approved preview hostname and dev Supabase project before browser execution. Preserve this gate for every new workflow. |
| QA-07 | Email verification, invitations and password recovery | AI Tool | **PARTLY RESOLVED** | Verified accounts and Auth lifecycle are proven. Automated verification/invitation/recovery email receipt and token lifecycle are not yet proven. Add local/disposable mail capture (e.g. local Supabase + Mailpit) and assert token expiry/replay without real delivery. |
| QA-08 | Convert all 2,358 scenarios into executable coverage | AI Tool | **OPEN — INVENTORY FIRST** | 2,358 is the canonical master count, not proof all cases are executable. Workbook reconciliation currently reports 35 MATCH, 45 MISMATCH, 2 MISSING_WORKBOOK, 679 workbook-only IDs and 65 master-only IDs. Complete #135; classify every scenario by browserless/headless/manual/not-built and execute in dependency order. |
| QA-09 | Role permissions, data isolation and security | AI Tool | **PARTLY RESOLVED** | RLS is enabled and database/persona probes exist. Extend cross-role and cross-tenant negative tests for Coach, Parent, Staff and unrelated family/academy; run only against local/disposable or dev fixtures and preserve evidence per rule. |
| QA-10 | Payments, WhatsApp and external integrations | AI Tool | **SIMULATED TESTS AVAILABLE; LIVE PROVIDERS OUT OF SCOPE** | Test UI state, generated links, webhook/idempotency contracts and fake provider adapters. Never press send, trigger live charges or call real external providers. |
| QA-11 | Failure recovery, retries and concurrency | AI Tool | **PARTLY RESOLVED** | Postgres workspace concurrency job and selected recovery tests exist. Expand deterministic fault injection for timeout, duplicate request, retry, partial write, cleanup failure and concurrent edits; prove idempotency and no silent overwrite. |
| QA-12 | Cross-browser and device testing | AI Tool | **PARTLY RESOLVED** | Current headless screen workflow installs Chromium only. Add Firefox/WebKit and responsive viewport projects where supported; use Android export/device emulation for coverage but do not claim physical-device acceptance without evidence. |
| QA-13 | Browser tool usage limits | AI Tool | **RESOLVED FOR AUTOMATED HEADLESS EXECUTION** | CI runs Playwright in GitHub-hosted Chromium without consuming interactive Chrome-control sessions. Use bounded workers, focused retries and artifact retention. Manual browser sessions are not a prerequisite. |
| QA-14 | Large datasets and performance testing | AI Tool | **PARTLY RESOLVED** | Local/disposable DB persona tests and generated 500-student scenario data exist. Add repeatable local/disposable performance profiles with declared targets, p50/p95, error rates and resource ceilings. Never load-test hosted Vercel/Supabase. |
| QA-15 | Excel reports and testing evidence | AI Tool | **RESOLVED FOR CURRENT REPORT PIPELINE** | Hosted workflow reconciles workbooks, creates dated HTML/XLSX/CSV and screenshot evidence, uploads artifacts and archives reports to `qa/reports`. Continue preserving source expectations and never mark unexecuted cases PASS. |

## Execution sequence

1. **Inventory gate (#135):** reconcile source folders, all workbook IDs, master IDs and test data; retain all source rows and tester evidence. Do not broaden execution while the scenario catalogue is ambiguous.
2. **Safe fixture gate (#136):** implement run-owned verified accounts, relational fixture manifest, normal UI writes under RLS, unconditional cleanup RPC, Auth deletion and residual-record verification.
3. **Journey gate (#136):** run the complete Coach path first, then Parent linking and dependent journeys. Keep prerequisites alive until downstream tests finish.
4. **Coverage gate:** map each approved scenario to an executable test class; add browserless tests first, headless screen journeys for UI behavior, and explicit NOT RUN/BLOCKED for unsupported physical-device or external-provider behavior.
5. **Security/reliability gate:** role isolation, recovery, retries, concurrency, cross-browser and local performance suites with bounded workloads.
6. **Evidence gate:** dated Excel/CSV/HTML, screenshots/traces, exact app/deployment/backend SHAs, fixture IDs and cleanup proof. Re-run affected checks after fixes.

## Safety and acceptance

- Never use production or APVerse.
- Never expose service-role keys, passwords, tokens or email contents in logs/artifacts.
- No real email, WhatsApp send, payment or provider API invocation.
- Browser writes only through the app and an explicit dev-only allowlist; privileged cleanup only through the service-role-only cleanup RPC.
- No destructive cleanup outside current run-owned IDs.
- No PASS without fresh evidence; distinguish PASS, FAIL, BLOCKED, NOT APPLICABLE and NOT RUN.
- A green workflow is not equivalent to product acceptance. Broad launch readiness remains **HOLD** until approved scenarios and role journeys have evidence.
