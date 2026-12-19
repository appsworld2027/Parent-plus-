# Q58 coachv3 independent review (Q58-review)

Target: Vercel Preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8 (MM c29fc28f), parentplus-dev, fictional accounts qa-r3-q58-review-coach / -staff, academy "Fictional R3 Q58-review Studio". Chrome headless 390x844, Asia/Kolkata. Scripts in review/scripts (password read from a file outside the repo). Screenshots in review/screenshots.

## Check 1 Completeness and format
| Item | Result |
|---|---|
| results.csv lines vs list | 111 = 111, no missing or extra ids |
| Statuses | PASS 59, FAIL 14, BLOCKED 2, NOT RUN 36; only allowed values |
| Non-PASS without specific reason | 0 |
| FAIL without issue id | 0 |
| NOT APPLICABLE rows | none |
| needs_screenshot=yes PASS without screenshot | 2 (coach-w5-tutor-extras-SC-027W, SC-042Q: local vitest evidence only, openly stated) |
| NOT RUN not carry or budget | 0 found |
Note: the lane has only 3 P0 rows (all PASS).

## Check 2 Evidence audit
22 screenshots opened (all 6 defect screenshots plus PASS spread). Matches: 5803, 5804 (device B greyed Save, via the 5804 and w5 Q7-012 images), 5806 (raw "out of range for type integer"), 5805 (coach-role tabs), X-020, X-009, SC-005, SC-016, SC-013, SC-016 families reject, SC-018, Q7-016, X-010 LA. Mismatches: QA-DEF-5801 screenshot is the v4 prototype only (app not shown); QA-DEF-5807 screenshot column points to the all-empty image, the proof is in 04-past-dates (shows "Q58 Clay Camp 2020-01-01 to 2020-01-02"); the 5804 column names a "double-tap" image. SC-005 nav image has a black lower half (capture artefact). Minor.

## Check 3 Re-execution (own accounts)
21 rows listed in REVIEW_CHECKS.csv: 17 re-executed and confirmed (all 3 P0, 3 other PASS, 8 FAIL incl. every new defect 5801 5803 5804 5805 5806 5807), 2 BLOCKED and 2 NOT RUN judged by reading the scenario (reasons hold). 0 mismatches on re-run. Not re-run: topbar-tiles-Q7-009 and menu-toast-Q7-011 (same defect 5803, confirmed on Today and Add a student).

## Check 4 Defect quality
No duplicate found in QA_SESSION_STATE.md for 5801-5807 (grep by wording). Severities plausible: 5805 S2 (a staff coach sees nothing, fail-closed, 403) fair; 5803/5804/5806 S3 fair; 5807 S4 fair; 5801 S3 is a product-parity gap, arguably S4. Steps reproduced. Suspected files are generic folders, not exact files.

## Check 5 Scope and secrets
Lane commits touch only testing/archive/2026-12-07/Q58-r3-coachv3/. Secret grep over the lane folder (excluding review) found nothing.
