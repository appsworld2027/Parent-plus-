# Coach Plus test pack: instructions for the testing AI

## Files
- Coach_Plus_Test_Pack.xlsx: master (Summary, Scenarios, Test_Data, Features, Test_Type_Guide, Earlier_QA_Audit)
- scenarios.csv and test_data.csv: the same Scenarios and Test_Data as plain text
- ../workbooks/<feature>.xlsx: one workbook per feature (Test Matrix, Summary, Test Data)
- Sources: docs/product/<feature>/SCENARIOS.csv and TEST_DATA.csv. Rebuild with python3 scripts/build-test-pack.py, then python3 scripts/scenario-workbook.py

## Safety rules (must follow)
1. Test only on a local build with fake or disposable backends, or the development project parentplus-dev (zcgcnycnanqkbdlwojln). Never production. Never the APVerse project.
2. Use only fictional data. Never real children, parents, phone numbers or photos.
3. Do not send any real message. Check WhatsApp links without pressing send.
4. Security, load and 100-request tests run only against local or disposable backends. Never load-test or attack a hosted service.
5. No destructive database actions on shared data. Never commit passwords, keys or tokens (public repository).
6. Test accounts need a verified email. @example.test addresses receive no mail: use local fixtures, or ask the founder for test accounts. Otherwise mark BLOCKED.


## Founder-authorized Vercel browser testing (2 December 2026)

The founder explicitly authorizes functional browser testing on the primary application URL:

- App: `https://parent-plus-varcel.vercel.app/`
- Development backend: Supabase project `parentplus-dev` (`zcgcnycnanqkbdlwojln`).
- Before each campaign, verify the exact Vercel deployment commit and confirm `config/public-client.json` still points to the development project. Stop if the backend target differs.
- Functional UI tests may run against this hosted Vercel bundle. Security, penetration, load and high-volume tests remain local/disposable only.
- The `e2e/hosted-vercel-smoke.spec.ts` suite runs in the existing Playwright CI job with a per-file `baseURL` override. It performs real Chromium navigation, clicks, form entry and UI assertions against the deployed bundle. It uses the existing fictional transport fixtures, which intercept Supabase HTTP requests. Therefore it validates the deployed UI but does **not** prove real Supabase persistence.
- Real backend acceptance must be a separately identified suite against `parentplus-dev`, using fictional, run-scoped records. The founder authorizes creating and deleting fictitious QA records in that development project. Tag each record with a unique run identifier and delete only records created by that run after dependent journeys finish. Never bulk-delete existing records.
- Do not use real family data, send real communications, initiate real payments or expose credentials. Use verified test accounts or a supported test signup flow; do not bypass authentication or email verification.
- Record the Vercel deployment SHA, app URL, backend project, browser version, test-run ID, test/data IDs and evidence for every executed scenario.

## How to run
1. Record commit SHA, environment, browser and date.
2. Order: Smoke, then P0, P1, P2. Priority is in the priority column (blank on existing rows: treat as P1).
3. Use the Test_Data rows with the same feature name. If input_value is blank and how_to_build_value is filled, build the value as described.
4. Write results only in tester_status, actual_result, tester_evidence, issue_id, environment, commit_sha, date.
5. PASS needs evidence you produced. prior_recorded_status is earlier history, not your result.
6. Cannot run it: BLOCKED with the reason. Planned feature not in the build: BLOCKED. Never guess.
7. expected_basis: "Spec" or "Code rule" mismatches are defects. For "General quality bar" or "Planned spec", report an unsafe result as a defect and an unclear product choice as a question.
8. If the product and the expected result disagree, check the feature's ACCEPTANCE.md and code before filing. Do not edit expected results to make a test pass.
9. Do not edit e2e/acceptance/ or application code during testing.

## Test data
Each feature test pass has 50 records. Mix: rule cases and input cases first (valid, invalid, boundary, Unicode, security probe), then fictional record variants. Some features take no typed input, so most of their records are setup variants. Test strings are stored as text; open CSV files as text so a spreadsheet does not run "=1+1".

## Defect report
Test ID, severity, steps, data ID, expected, actual, evidence, commit, environment.
