# Coach Plus test pack: instructions for the testing AI

**Rules for every AI tool are in [`qa/ai-qa/README.md`](../../qa/ai-qa/README.md) section 0** (cloud-only route, two layers, remark columns, this file as the single scenario index). Remark columns `remark_category`, `remark`, `suggestion`, `impact`, `effort`, `remark_evidence`, `remark_by` hold expert quality feedback and never change `tester_status`.

## Founder testing direction — 2 Dec 2026

Vercel web preview is the primary functional test interface for both Coach Plus and Parent Plus, using only the verified `parentplus-dev` project (`zcgcnycnanqkbdlwojln`). Run every applicable feature through the deployed browser UI; use Playwright, Vitest, component, database and other automated tests as complementary evidence, not as substitutes for hosted journey coverage. Record the exact deployment commit separately from branch head and automated-run commit. An older preview may be tested, but do not certify newer code from it.

The founder authorizes adding, updating and deleting **fictional test data** on the dev project. Use a unique run identifier and owned fixtures, record their identifiers, verify role access, preserve unrelated records and clean up only run-owned data after dependent cases finish. Use supported verified test-account provisioning; do not bypass authorization, send real communications or store credentials in results. Use local/disposable services for security/load cases and simulated external side effects.


## Mandatory screenshot evidence — founder directive, 3 Dec 2026

- Use real headless Playwright against the verified non-production Vercel preview as the primary UI QA method. Every executed UI scenario must capture at least one real screenshot linked to its **exact canonical test ID**; capture relevant state before and after the action, and each distinct validation or failure state where applicable.
- Name evidence `<test_id>--<state>-<sequence>.png`. Preserve images, diagnostics, exact tested/deployed SHA, data/fixture IDs, actual results and expected results in the standard dated HTML/Excel/CSV report. For a failed test, capture the actual failure state; never reuse an unrelated image or fabricate evidence.
- An assertion result alone is insufficient for a certified UI scenario: a PASS without a valid matching screenshot must be BLOCKED pending screenshot evidence. An uncaptured failure must remain visible as an attempted failed assertion and an evidence blocker. A screenshot alone does not prove the expected result. Partial flows stay BLOCKED even when an image is present.
- Every canonical scenario, including unexecuted ones, must appear in the per-scenario screenshot coverage register; mark missing evidence explicitly instead of silently treating it as coverage. Report the screenshot coverage numerator and denominator separately from raw screenshot count. Never claim full screenshot coverage until all required scenarios are actually executed and evidenced.
- Non-UI security, database, load, integration and device scenarios require their real test method and independently verifiable raw evidence. Where a truthful screenshot can show a relevant actual result, include it; do not substitute a screenshot for technical assertions or claim browser coverage for non-browser checks. Report remaining evidence gaps.

## Files
- Coach_Plus_Test_Pack.xlsx: master (Summary, Scenarios, Test_Data, Features, Test_Type_Guide, Earlier_QA_Audit)
- scenarios.csv and test_data.csv: the same Scenarios and Test_Data as plain text
- ../workbooks/<feature>.xlsx: one workbook per feature (Test Matrix, Summary, Test Data)
- Sources: docs/product/<feature>/SCENARIOS.csv and TEST_DATA.csv. Rebuild with python3 scripts/build-test-pack.py, then python3 scripts/scenario-workbook.py. The master builder reads all canonical source folders without modifying them. The historical aliases coach-plus-child-card and coach-plus-trial-waitlist map to child-card and trial-requests respectively; existing scenario and fixture IDs stay unchanged. The master records historical source results separately and never treats them as current execution.

## Safety rules (must follow)
1. Test only on a local build with fake or disposable backends, or the development project parentplus-dev (zcgcnycnanqkbdlwojln). Never production. Never the APVerse project.
2. Use only fictional data. Never real children, parents, phone numbers or photos.
3. Do not send any real message. Check WhatsApp links without pressing send.
4. Security, load and 100-request tests run only against local or disposable backends. Never load-test or attack a hosted service.
5. No destructive database actions on shared data. Never commit passwords, keys or tokens (public repository).
6. Hosted DEV write journeys require an explicit one-time founder-approved request at `testing/qa-runs/requests/hosted-write.json`. It must name the exact target commit, immutable Vercel deployment URL and Vercel deployment ID, `parentplus-dev` project ID, and the permitted synthetic journey scope. The workflow runs only when the push commit message contains `[run-dev-qa]` or a manual dispatch explicitly sets `allow_dev_mutations=true`; it verifies the Vercel commit status, deployment ID and immutable URL before provisioning. It creates run-scoped fictional Coach, Parent and Staff Auth users through the Supabase Admin API with `email_confirm: true`; no email is sent. The browser signs in through the actual app using those credentials and normal email validation remains enabled. Never disable email verification globally, expose the DEV secret to the browser, or use fictional addresses in production. Use only the reserved `example.test` domain and `qa-coach-`, `qa-parent-` and `qa-staff-` prefixes. Cleanup verifies run-owned relational rows are absent, revokes captured refresh sessions, then deletes Auth users and verifies their absence. If any cleanup stage fails, retain affected Auth users for recovery. Real inbox verification and recovery-email delivery remain separate tests using a controlled mailbox or local Mailpit.
7. The hosted QA agent seeds one deterministic run-scoped dependency chain through the real application UI and reuses it across serial scenarios: Coach Auth → Academy → fee-enabled Batch → Student/Child + Enrollment → Class session → Attendance → Parent Family/Child + approved Coach connection → Fee invoice → synthetic manual payment → reversal/void → Staff invite and assigned-batch access. The same Student/Enrollment is reused for class, attendance and fees. The run report records entity IDs, creator scenario, consumer scenarios and cleanup verification in `FIXTURE-DEPENDENCY-CHAIN.csv`. Synthetic manual payments are ledger-only test records; no payment gateway or real money is involved.
8. Never write credentials, access tokens, refresh tokens, OTPs, invite codes, captured recovery action links or service keys to a committed report. The private fixture manifest and captured recovery action link are ephemeral and are removed after cleanup.

## How to run
1. Record commit SHA, environment, browser and date.
2. Order: preflight and fixture preparation, Smoke, then P0, P1, P2. Priority is in the priority column (blank on existing rows: treat as P1). Within each phase follow a dependency-ordered user journey; if a later-priority prerequisite is needed, create it as setup rather than prematurely marking that scenario PASS.
3. Use the Test_Data rows with the same feature name. If input_value is blank and how_to_build_value is filled, build the value as described.
4. Write results only in tester_status, actual_result, tester_evidence, issue_id, environment, commit_sha, date.
5. PASS needs evidence you produced. prior_recorded_status is earlier history, not your result.
6. Cannot run it: BLOCKED with the reason. Planned feature not in the build: BLOCKED. Never guess.
7. expected_basis: "Spec" or "Code rule" mismatches are defects. For "General quality bar" or "Planned spec", report an unsafe result as a defect and an unclear product choice as a question.
8. If the product and the expected result disagree, check the feature's ACCEPTANCE.md and code before filing. Do not edit expected results to make a test pass.
9. Do not edit e2e/acceptance/ or application code during testing.

## Dependency-ordered execution

1. Preflight: confirm preview deployment SHA, matching dev config, test-account verification and fixture availability; inventory every feature workbook and reconcile master/additional IDs. Assign a run ID, map scenario IDs to data IDs and roles. Prepare isolated verified fresh and returning coach/owner, parent, staff/assistant and any supported other roles before functional execution. No passwords in reports.
2. Smoke: reach sign-in and both signup paths; verify each role's entry and each feature's screen as its prerequisites become available. Create missing prerequisites through normal app flows, or seed clearly labeled fictional records when needed; distinguish seeded setup from tested creation behavior.
3. P0, P1, P2 (repeat the corresponding priority through this journey): account and academy/family onboarding → academy setup/profile/listing → batches/classes/schedule → fictional parent/child and enrolment/invitations/trials → attendance, safety, teaching path, posts/feedback → parent discovery and acceptance, linked child views, inbox and replies → fee plans/invoices and simulated payment states → staff/role lifecycle, reports, settings, support, exports/closure. Exercise alternate/negative/boundary/empty/recovery and cross-role effects at the appropriate priority; use disposable backends for protected security/load probes. Exact dependencies and coverage come from the current workbooks, not this illustrative order.
4. Keep prerequisite fixtures until dependent cases are complete; use separate disposable records for deletion, archive, failure and destructive lifecycle scenarios. Log evidence and fixture IDs at each step; investigate a FAIL without blocking unrelated journeys. Record BLOCKED with the precise missing prerequisite and resume once repaired.
5. Preserve original workbook expectations. Save dated result copies in `testing/YYYY-MM-DD/<run-id>/` with per-test evidence and coverage reconciliation, plus defects with test/data IDs. Separate hosted, automated, and database evidence; no blanket PASS from suite totals. Report clean-up outcomes and remaining gaps.

## Test data
The original 54 datasets contain 50 records each. The remaining 26 datasets contain scenario-derived fixture templates (one per source scenario), retaining the explicit source input, setup and expectation. Expand these with feature-specific valid, invalid, boundary, Unicode and security variants where applicable; use only disposable services for security probes. Fixture availability is not execution evidence. Some features take no typed input, so most of their records are setup variants. Test strings are stored as text; open CSV files as text so a spreadsheet does not run "=1+1".

## Defect report
Test ID, severity, steps, data ID, expected, actual, evidence, commit, environment.
