# Q52-review (independent review of lane Q52 login, round 3)

Target: Vercel Preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8. Lane commit reviewed: 5d7cce44. My accounts: qa-r3-q52-review-coach, -parent, -su (fictional, passwords kept outside the repository).

## Check 1 Completeness and format
| Item | Result |
|---|---|
| results.csv lines vs list | 220 rows = 220 list rows, same ids, no duplicates |
| Statuses | 118 PASS, 46 BLOCKED, 31 NOT RUN, 24 FAIL, 1 NOT APPLICABLE; all valid |
| Non-PASS without specific reason | 0 |
| needs_screenshot=yes PASS without a file starting with its test_id | 0 |
| Evidence paths that do not exist | 0 |
| NOT RUN not carry or budget | 0 (14 carry, 17 budget) |
| NOT RUN budget reason | Questionable: lane says it finished well inside the 3.5 h budget, so 17 rows left for budget is not credible (e.g. web-push-X-009 two tabs was feasible). |
| NOT APPLICABLE | support-cases-SC-005: V4_DELTA.md line 187 S-43 does say scrub with coach review; ACCEPTANCE.md SC-05 still says refuse (conflict not mentioned). |
| BLOCKED reasons | Most hold (no e2e runner, no delivered e-mail, no diagnostics screen). account-export-closure-Q7-001 does not hold (a fresh account could be made). |

## Check 2 Evidence audit (21 screenshots opened)
Defect shots: HD-002, SC-002, X-022 (recovery), X-025, X-026, web-push-X-024, X-012, X-027, SC-004-V2, Q7-005, Q7-004. PASS shots: isolation X-008, session-stability X-001, signin X-007, signup X-024, web-push-X-013 and others.
- Match the claim: HD-002 (long name overflows list), SC-002, recovery 429, X-025, X-026, X-027, SC-004-V2 (Closed, no Reopen), Q7-004 (export failed), X-007, X-024 (signup), X-001 (draft text kept).
- Weak: web-push-X-024, X-012 and X-013 screenshots are scrolled so the error message claimed is NOT visible (message sits at page top). Behaviour is real (I reproduced it) but the evidence image does not show it; this includes the P0 PASS row X-013. Q7-005 image shows the list, timing only in logs. isolation X-008 image is a text rendering of a log, not an app screen.

## Check 3 Re-execution (23 rows touched, 17 re-executed in full or in part)
See REVIEW_CHECKS.csv. 8 P0 PASS rows re-executed: all behaviour CONFIRMED (X-013 evidence weak). Defects 5201, 5202, 5203, 5205, 5207, 5208, 5209, 5212, 5213 reproduced. Not re-run: 5204, 5206, 5210, 5211. Two rows judged on reason: Q7-001 NOT CONFIRMED, web-push-X-009 NOT CONFIRMED.

## Check 4 Defect quality
- No duplicates found in testing/QA_SESSION_STATE.md or earlier DEFECTS.csv (searched 57014, holiday truncation, session_not_found, over_email_send, Reopen).
- 5202 and 5201: input maxlength caps typing at the limit, so the screen shows the field stop and the saved text is cut. Real gap against the SC-02 wording (refuse over 300) but S4 is arguable, S3 is acceptable.
- 5203 S3 and 5211 S2: 5203 is real (500 after 8-11 s for every signed-in user); 5211 follows from it; S2 fair because backup is unusable on a large academy.
- 5208 S4, 5212/5213 S3: reproduced; steps reproduce; suspected files plausible.

## Check 5 Scope and secrets
- git log origin/qa/round-3 --name-only for QA R3 Q52 commits: only testing/archive/2026-12-07/Q52-r3-login/ paths.
- Secret grep on the lane folder (excluding review): no hits.

## Verdict
PARTIAL. No false PASS on a P0 row. Correct: web-push X-009 and Q7-001 reasons, and re-capture X-012, X-013, X-024 screenshots at page top.
