# Write-journeys run 47766887574 (Q18 reading, 7 Dec 2026)

Founder-approved request `FOUNDER-20261207-DEV-COACHPLUS-1a5e635-R5`. Target: MM/development 1a5e6357, preview `dpl_65cH5jaH65vpkRySdACehgxUMCc7` (parent-plus-varcel-1okqneqan-appsworld2027.vercel.app), backend parentplus-dev. Workflow run: https://github.com/appsworld2027/Parent-plus-/actions/runs/47766887574 (artifact `parent-plus-write-journeys-47766887574-1`).

**Authenticated journeys: 25 PASS, 6 FAIL.**

| Journey | Status | Reading |
|---|---|---|
| coach-v7-paths-X-001 (QA-DEF-902) | PASS (pin flipped) | The test was pinned `test.fail` and passed ("Expected to fail, but passed"): My Teaching Path now opens the per-batch path view. QA-DEF-902 is closed. The pin must be removed. |
| core-parent-identity-X-002 | FAIL | QA-DEF-4101: Students screen showed "Your roster could not be loaded … Reference: PP-WQPG00-1"; "View profile for <student>" never appeared (90 s). |
| QA-SCH-CONTRAST-001 | FAIL | QA-DEF-4101: after "Batch saved." the screen stayed on "Please wait for the save to finish", so "Add a class" stayed unavailable (90 s). |
| Q20-P05 (QA-DEF-2001) | BLOCKED | Depends on core-parent-identity-X-002. |
| Q20-P02, coach-v5-upi-X-002 | BLOCKED | Held by QA-DEF-301 (saving a UPI id writes academy_payment_settings, which cleanup cannot remove yet). |

**Cleanup:** `qa_cleanup_parent_plus_run` returned HTTP 403. The previous run (47688115112) got 400 from the invoice trigger. service_role still has EXECUTE (read-only check). The 403 is one of the function's own 42501 ownership checks ("not a run-owned QA account" or "academy/family is not owned by the supplied QA Coach/Parent"). Recorded under QA-DEF-301 and sent to P102 (#390). Run-owned fixture IDs are kept in the artifact's sanitized summary; no other data was touched.

**Supabase logs, 06:50 to 06:58 UTC:** no server error for the roster load. Every 401 and permission-denied entry is the run's own deliberate signed-out access probe. So QA-DEF-4101 is client-side: a request that hangs or fails without a server error.

**Legacy mocked-backend Playwright suite (same run):** 670 tests, 457 PASS, 210 FAIL, of which 208 are 30 s timeouts. That harness certifies no canonical scenario (see HOSTED-PLAYWRIGHT-SUMMARY.md). It is reported here but not filed as defects.

**Unit and component report:** PASS, 4256 of 4256.
