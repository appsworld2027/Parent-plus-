# Q61-review2 (adversarial lens)

Method: read all lane CSVs, RUN_LOG, logs and 12 key screenshots; checked source at MM/development dc78451c; re-executed QA-PC-011 link probes on the pinned preview without signing in (7 link shapes: valid, 40-char, 68-char, non-hex, UPPERCASE, text, empty; script in probe-invite-link.js.txt). No accounts created (auth budget spared); no writes.

| Check | Result |
|---|---|
| QA-PC-011 link handling (signed out) | Hash removed in all 7, history.length 2, no page error, only valid 64-hex code stored in sessionStorage |
| QA-PC-011 used / other-guardian / approval / coach signed in | Not re-run by me; lane screenshots consistent |
| QA-DEF-4101 Partly fixed | Supported by logs; no Fast 3G; first stall try was not stalled |
| QA-PC-006, QA-PC-008 PASS | NOT CONFIRMED: proven only with rewritten due dates; linked rows BLOCKED; recommend BLOCKED |
| QA-DEF-6101 | Confirmed in source, not a duplicate, S3 right |
| Format | results.csv cites a non-existent logs/RUN_LOG.md; DEF_RETEST.csv lacks QA-DEF-2701 and 2702 |
| Scope and secrets | Clean |

Other PASS rows were not re-executed by me and are marked COULD NOT CHECK (see REVIEW_CHECKS.csv); none contradicted by the evidence read.
