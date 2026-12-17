# Q72 lane report: Guest and Platform QA/support, V4 cells (J-GU-1-V4, J-GU-9-V4, J-SU-9-V4), build cfd8cd030dc3 (V4+ on by default)

Run 17 Dec 2026. Rows 84: PASS 57, FAIL 16, BLOCKED 8, NOT RUN 2, NOT APPLICABLE 1. Files: RESULTS.csv, DEFECT_DRAFTS.csv (8 drafts, 7 new), evidence/, scripts/.

## Biggest limit (read first)
The parentplus-dev REST layer (PostgREST) did not answer for about an hour (rest/v1/rpc timeouts at 20-45 s; auth/v1 intermittently timing out). The database itself was healthy (SQL reads worked). Own accounts could not be created, so every row that needs real data is BLOCKED(backend): real published page by token and slug, unpublish then old link, real enquiry submit and inbox, rate limit, support case with context, stale-revision error, operator view, server head of a real slug (Q72-B01 to B08). Nothing was written to the backend.

## How it ran
- Hosted preview dpl_2CTuvjZ (real build) driven by Playwright at 390 (main), 360, 1280 and 1024. For guest rows the backend was replaced by browser-level mocks (route interception of the Supabase host) so the real UI code ran against fixed pages, offline, null (unpublished), hung and server-refusal cases. These are a proxy for the data path, not proof of it; the DB-side not-found behaviour was proven by one read-only SQL (Q72-DB01).
- Signed-out Explore preview + ?devtools=1 gave the Support and safety diagnostics for the Platform rows.
- Expected results are in the scripts/CSV before each run; FAILs were reproduced by the second pass of the same checks (P-rows, E-rows) or are deterministic UI structure.

## Findings (DEFECT_DRAFTS.csv)
Top: DD-01 malformed /c/ links open the coach sign-in (S3); DD-02 error and not-found states have no Try again, no onward link and no alert role (S3); DD-03 build stamped "local" so diagnostics carry no commit (S3); DD-04 FAQ answers days and times separately (S3, may mislead a parent); DD-05 to DD-07 copy and a11y friction (S4). No privacy or money defect found: no contact details on the page, injection and phone/address questions leak nothing, double tap sends one enquiry, offline submit keeps typed values and retry works, diagnostics hold only enumerated fields. Known defects not re-reported: QA-DEF-6311 (robots), QA-DEF-6330 (inbox flooding) referenced.

## Not covered
Real data journeys (above), real WhatsApp preview, Hindi UI (guest page has no language option), axe run (only manual contrast, heading, focus checks), crash-screen recovery covers the dev control only, diagnostics tamper test (Q72-SU04/05) invalid on web storage and left NOT RUN. Accounts qa-q72-* were not created. Fictional data only; none persisted.
