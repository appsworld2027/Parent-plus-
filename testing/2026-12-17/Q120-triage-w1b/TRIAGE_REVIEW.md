# Q121 independent review of the Q120 triage (W1b/W2)

Scope: read-only spot-check of DEFECTS_W1B.csv, REJECTED.csv, RETEST_STATUS.csv, W1B_SCOREBOARD.md and FIX_PROPOSALS_FOR_P125.md against the 20 lanes' DEFECT_DRAFTS.csv. No tests run, backend untouched.

| # | Check | Result |
|---|---|---|
| 1 | Every draft accounted for | PASS. 157 drafts across 20 files. 143 are cited by id in the evidence column of a QA-DEF entry; the other 14 are Q72 DD-01..08 (cited as Q72-DD-nn), Q117-D1, Q77-D06, Q82-D2, Q97-D13 (all mapped to QA-ENV rows or QA-DEF 6359-6363/6405/6418/6419) and Q93-D04 and Q118-D01 (covered by REJ-10 and REJ-11). No distinct defect lost. |
| 2 | Duplicates really merged | PASS. 16 drafts feed two entries each (for example Q93-D25 to 6348 and 6409, Q69-D-09/Q96-D03/Q114-D05 to 6356 and 6441); each is a deliberate split of one draft covering two distinct symptoms, not an accidental double count. No two entries describe the same defect. |
| 3 | Counts consistent | PASS after one correction. 98 QA-DEF + 5 ENV = 103 rows; severities S2 2, S3 48, S4 48 matched the scoreboard before correction 1 below. |
| 4 | Severity follows rubric | PASS with one correction and two notes. No S1 filed and none warranted. Both S2 (6345, 6346) fit "core journey blocked for a role" and "safety information hidden", but both are UNVERIFIED and may be a missing assignment row rather than a code defect; keep S2 provisional until re-diagnosed (the CSV already says so). Correction 1: QA-DEF-6428 (first-run Today shows 8 prompts) was S3 for polish only; re-graded S4. Note A: QA-DEF-6348 (money, overdue shown on day one, no charge taken) is S3 with Q118 agreement; acceptable but it is the closest S2 candidate. Note B: QA-DEF-6386 (analytics constraint accepts any word, needs a tampered client of the coach's own account, CONFIRMED) is S3 contained; acceptable. Note C: RETEST_STATUS keeps S2 for the W1a QA-DEF-6343 (60 s bearer-link image) and Q117 says it looks inflated; its original severity is the W1a register's, so left as is, recommend P125 treat it as S3. |
| 5 | Proposed fixes plausible and minimal | PASS. Items 3, 5, 6, 12, 17 are the risky ones and each is already hedged: re-diagnose before touching RPC role checks (3), C9 tests for coach announcement audience (5), product decision logged as PROVISIONAL (6), explicit aria-checked rather than the rejected accessibilityState fix (17, REJ-11). Item 25 flags the font-embedding decision as a product reversal. File paths named in REJ-20 were corrected. |
| 6 | No false positive left in | PASS. REJ-10 to REJ-22 remove the toast claim, the 20-children expectation, timing severities measured during 504s, the attendance hang (now QA-ENV-03), and lane misgradings. Remaining UNVERIFIED rows (61) are labelled as such; none contradicts a verifier finding. |
| 7 | No secrets in files | PASS. No file in Q120-triage-w1b or in any Q*/ lane folder contains the contents of either secrets/*.pw file. The strings `sb_secret` and `eyJ` appear only inside redaction regexes in lane scripts (scripts/lib.mjs, q.mjs, pw.mjs, nf32a.js) and as the words "sb_secret, n..." in Q82/RESULTS.csv line 13; no real key or JWT (searched for eyJ followed by 20 or more token characters, and sb_secret_ followed by 8 or more: 0 hits). The sb_publishable_ key (27 occurrences) is the public client key. |

## Corrections applied

1. DEFECTS_W1B.csv: QA-DEF-6428 severity S3 to S4, justification rewritten, priority stays P2.
2. W1B_SCOREBOARD.md severity table: S3 NEW 41 to 40 and total 48 to 47; S4 NEW 47 to 48 and total 48 to 49 (grand total 98 unchanged).

## Not changed (for the founder or P125)

- Scoreboard prose elsewhere that quotes "S3 48 / S4 48" (if any) was not found by grep; only the table needed edits.
- QA-DEF-6343 severity left S2 pending a product view on bearer-link design.

Counts after review: 103 rows (98 QA-DEF + 5 ENV), S1 0, S2 2, S3 47, S4 49 (incl. 1 DUPLICATE-OF), 38 retest rows, 13 rejected rows.
