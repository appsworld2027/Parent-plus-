# Checkpoint: Coach Plus test pack (29 Nov 2026)
Product: Parent Plus / Coach Plus. Branch: MM/development.

## Objective
Detailed scenarios for all features (CSV/Excel) in GitHub for another AI tool to test, existing ones enhanced, 50 test data records per test pass on a separate sheet.

## Decision (not separately approved)
"50 test data for each test pass" read as 50 records per feature test pass (48 features, 2,400 records).

## Done, with evidence
- testing/test-pack/ (README with tester instructions, master xlsx, scenarios.csv, test_data.csv)
- 1,815 scenarios: 304 existing (unchanged, 0 CSV lines removed) + 1,511 added, all NOT RUN
- docs/product/<feature>/TEST_DATA.csv and testing/workbooks/<feature>.xlsx (Test Data sheet) for 48 features
- Checks run: unique IDs, 50 data rows per feature, workbook row counts, 553 formulas with 0 errors, stable rerun
- Generator: scripts/build-test-pack.py, then scripts/scenario-workbook.py

## NOT RUN
No product test was executed. Added scenarios were not independently reviewed. Many are standard checks applied per feature; expected_basis marks which come from spec or code and which from a general quality bar. Record-variant data are setup records, not distinct input values. Workbooks not opened in Microsoft Excel.

## Risks
Planned Coach Plus slices may not be built (mark BLOCKED). Claude Code works on the branch in parallel: rebuild the pack after features change.

## Next step
Testing AI follows testing/test-pack/README.md: Smoke, then P0.
