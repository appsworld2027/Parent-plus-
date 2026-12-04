# Parent Plus QA execution checkpoint — 3 Dec 2026

**Run ID:** RUN-0050-IST  
**Checkpoint time:** 2026-12-03 00:50 IST  
**Repository:** appsworld2027/Parent-plus-  
**Working branch:** MM/development  
**Branch head before this checkpoint:** c5af523d67db542fc5a6907ff0a73a6ef129395d  
**Deployed main commit:** 301c3989cb9c5ccfa060766de6f3ecf4caf57625  
**Application tab inspected:** https://parent-plus-varcel.vercel.app/  
**Supabase project:** parentplus-dev (zcgcnycnanqkbdlwojln), ACTIVE_HEALTHY

## Scope and result

This is a blocker-investigation checkpoint, not a completed application test run. No new canonical scenario is marked PASS.

The canonical `testing/test-pack/scenarios.csv` on MM/development contains 2,358 rows across 55 features. A proper quoted-CSV parse confirms all 2,358 `tester_status` values are `NOT RUN`. The feature workbook directory on main contains 80 XLSX files. `test_data.csv` contains 2,750 rows (50 per feature). The previous chat report's 1,465 BLOCKED / 885 NOT RUN summary was incorrect and must not be used as the authoritative inventory.

## Chrome access

The connected Chat-mode browser exposes read-only tab inspection only. The selected tab is the Coach Plus sign-in page at the application URL above. The visible page contains Coach and Parent signup links, email/password inputs, Sign in, Create account and Forgot password actions. The browser tools available in this session cannot click, type, navigate, capture interactive console state or submit forms. The current tab list contains only the application and ChatGPT; no Supabase dashboard tab is open.

No authenticated UI journey was executed in this checkpoint.

## Authentication and fixture blockers

Read-only Supabase checks confirm:
- Project parentplus-dev is ACTIVE_HEALTHY.
- 9 Auth users exist; 8 have verified email addresses.
- 3 verified users use the example.test domain, but none match the test-pack account patterns coachNN@example.test or parentNN@example.test.
- 5 other verified accounts use non-test domains and must not be assumed to be fictional QA identities.
- No academy named TEST Studio% and no student named Test % were found.
- Existing development records are mixed and are not safe to treat as run-owned fixtures.

The repository test-pack README requires verified test accounts, explicitly notes that @example.test does not receive mail, and prohibits Auth bypass or direct auth.users mutation. No supported Auth-user provisioning operation is exposed through the connected Supabase tools in this session. Passwords were not retrieved, reset or stored.

The prior 2 Dec QA fixture register lists seven run-owned synthetic records. They were not modified in this checkpoint; preserve them until their dependent scenarios are complete, then clean up only the registered IDs.

## Deployment identity

The deployed main alias is configured in the deployed commit's config/public-client.json to use parentplus-dev. The deployment is main commit 301c3989cb9c5ccfa060766de6f3ecf4caf57625. MM/development was c5af523d67db542fc5a6907ff0a73a6ef129395d at checkpoint time. The branch and main refs are diverged (27 commits ahead, 1 behind in the comparison); record the deployed commit separately from branch and test-run commits.

## Existing automated evidence — separate from live authenticated journeys

- Vercel Chromium Playwright: 103 passed, 0 failed, 0 skipped (run 46935134572). This uses a fictional in-page backend transport and is not proof of live Supabase persistence.
- Disposable local Supabase service tests: 13/13 journeys and 10/10 safety/migration guards passed (run 46935775736). This uses a 14-migration core profile and is not a full replica of parentplus-dev.
- Parent Plus full validation on preceding branch commit 5041725 failed in the browserless report: 2,151/2,155 passed, 4 unit/in-memory DB failures. Its Playwright foundation and PostgreSQL workspace-concurrency jobs passed (run 46941191705).
- Full validation run for c5af523d67db542fc5a6907ff0a73a6ef129395d was cancelled (run 46939834751).
- Main full validation run 46902540011 remains queued at the time checked.

These suite totals are supplemental evidence only and must not be mapped wholesale to individual workbook scenarios.

## Actions performed in this checkpoint

- Read the test-pack README, canonical scenarios CSV and test-data CSV on MM/development.
- Inventoried the 80 workbook filenames on main.
- Read the previous 2 Dec QA run reports, fixture register and execution checkpoint.
- Inspected the connected application tab and verified its visible sign-in entry screen.
- Checked Supabase project health, Auth account counts, fixture-name availability and selected entity counts using read-only SQL.
- Verified deployed configuration, branch/deployment SHAs and recent GitHub Actions outcomes.

## No changes made

No application code, product configuration, Auth users, passwords, Supabase records, test expectations or existing QA fixtures were changed. No production data was accessed or modified. No test messages or payments were sent.

## Exact prerequisites to resume live UI execution

1. Enable an interactive Chrome control surface in Chat mode that supports real click, type, navigation and observation. The current Chat browser connector is read-only; no interactive handoff is available in this session.
2. Provision verified fictional Coach owner, second Coach, Parent and any supported Staff/Assistant test identities through a supported Supabase Auth admin flow. Keep credentials in an approved secure secret store, never in chat, reports or repository files.
3. Prepare uniquely labelled run-owned fixtures on parentplus-dev, retaining dependent data until the relevant journey tests finish.
4. Resume the required sequence: preflight, Smoke, P0, P1, P2, following the workbook dependencies and recording evidence against exact scenario and data IDs.
5. Keep security, load and 100-request probes on local/disposable backends only. Test feature-flagged Parent Attendance only in the approved non-production flag-enabled environment.

**Current disposition:** BLOCKED for authenticated live Chrome journeys by unavailable interactive browser control and missing usable verified test credentials. Environment and inventory preflight completed; comprehensive QA and launch readiness are not established.
