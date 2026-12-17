# Lane Q85: triage / defect manager, W1a

Inputs read: RESULTS.csv, DEFECT_DRAFTS.csv and LANE_REPORT.md of Q68, Q71, Q73, Q76, Q78, Q79, Q80, Q81; VERIFY.csv and VERIFY_REPORT.md of Q83 and Q84; QA_SESSION_STATE.md (highest id QA-DEF-6306), RISK_REGISTER.csv, RISK_NOTES.md, LANES.csv, JOURNEY_MATRIX.csv, MODULE-CONTRACTS.md. No tests run, no accounts used, nothing outside this directory written (scripts/build.py regenerates DEFECTS.csv and REJECTED.csv).

Outputs: DEFECTS.csv (38 rows: 28 NEW, 9 DUPLICATE-OF, 1 KNOWN-FIXED-REGRESSED; QA-DEF-6307 to 6344), REJECTED.csv (9), W1A_SCOREBOARD.md, RESULTS.csv (4 triage checks).

Rules applied: filed only verifier-CONFIRMED defects (25) or defects with lane evidence a verifier could not or did not re-run (13, marked UNVERIFIED); unconfirmed contention hangs (V84-01, D-Q71-04), false positives and test-quality findings went to REJECTED.csv; known items kept as DUPLICATE-OF rows for traceability. Severity follows the S1-S4 rubric; where I differed from a lane draft the justification says so (QA-DEF-6324 S2 vs lane S3). Duplicate matching was by symptom against QA_SESSION_STATE.md and RISK_REGISTER.csv; owner modules are best-fit module numbers from MODULE-CONTRACTS.md and should be confirmed by the fixer.

Honest limits: dedupe against the register is by reading symptoms, not by re-testing; status of known ids (e.g. QA-DEF-2802 "Fixed") is as written in the register. Coverage CSVs were not edited.
