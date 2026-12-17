# Q83 lane report
Ran: independent re-execution of Q78-Q81 FAILs and S1/S2/high-risk PASS rows with fresh qa-q83-* accounts (scripts/v1-v12.mjs, evidence/run.log). 59 verification rows in VERIFY.csv; own results in RESULTS.csv.
Did not run: UI/Playwright rows, handed-off media signed-URL replay (ADV-08.1/08.5), EXIF, voice/FAQ AI rows, trial limits, remaining sample rows (see VERIFY_REPORT.md).
Limits: single run per FAIL (all deterministic); some sub-legs used wrong RPC names and were excluded. Details: VERIFY_REPORT.md.
