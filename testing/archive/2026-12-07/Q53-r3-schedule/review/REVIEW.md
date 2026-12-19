# Q53 schedule lane: independent review (Q53-review)

Target: Vercel Preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8 (MM c29fc28f). Own fictional accounts qa-r3-q53-review-coach / -parent, academy "Fictional R3 Q53-review Studio". Playwright, headless Chrome, 390x844, Asia/Kolkata. Scripts in review/scripts, screenshots in review/screenshots (<test_id>--R<NN>-<step>.png). No SQL used.

## Check 1: completeness and format
| Item | Result |
|---|---|
| Lines in results.csv vs list | 165 = 165, none missing, none duplicated |
| Statuses | only PASS 27, FAIL 11, BLOCKED 11, NOT RUN 116 |
| PASS with needs_screenshot=yes | all have a screenshot starting with the test_id (0 missing); all evidence paths exist |
| NOT RUN | 14 carry + 102 budget; allowed kinds; NOT APPLICABLE 0 |
| Non-PASS reasons | BLOCKED and NOT RUN specific; 11 FAIL rows have an empty status_reason (detail only in actual_result): 11 minor format problems |

## Check 2: evidence audit (opened 20 screenshots, 10 of the lane plus my own)
Matches claim: cancel-reason-X-016 (401 retry), SC-014/X-004 (no message), X-025 (clipped labels at 320), CP11.3-B and CP11.3-N (saved with no warning), SC-012 (browser-only note beside approved version), X-029 (parent sees approved text), CP6.4-B (holiday removed). Weak: cancel-reason-X-010--02-parent-notice.png shows parent Home with "1 new update" but not the notice text, so QA-DEF-5301 is not visible in the image (it does reproduce, see below). X-012 screenshot is not a restore-401 view.

## Check 3: re-execution (20 rows, 18 confirmed)
See REVIEW_CHECKS.csv. P0 PASS re-run and confirmed: cancel-reason-X-010, schedule-changes-X-006, core-classes-attendance-X-016, teaching-path-X-006, X-019, X-029, class-instructor-X-010 (override only). Other PASS confirmed: venue SC-002, holiday X-004, announcements X-005, teaching-path SC-013. All six new defects reproduced (5301-5306). Not confirmed: schedule-changes-X-012 (BLOCKED reason does not hold; the restore under 401 can be run and shows no message at all, recommend FAIL). Not re-run: cancel-reason-X-030 (BLOCKED, plausible), class-reminders-X-006 (known 4002).

## Check 4: defect quality
| Defect | Finding |
|---|---|
| 5301 | New, S3 fine, reproduces |
| 5302 | New (3801 was other screens), S3 fine; also affects restore (X-012) |
| 5303 | Same family as open QA-DEF-3705 (message wiped); reproduces even after waiting, so link to 3705 |
| 5304 | Duplicate of open QA-DEF-3706 (S4); S3 too high |
| 5305 | New, S4 right |
| 5306 | New, S3 acceptable |

## Check 5: scope and secrets
Lane commits touch only testing/archive/2026-12-07/Q53-r3-schedule/. Secret grep over the lane folder: nothing found.

## Verdict: PARTIAL
No false PASS found. One row (schedule-changes-X-012) is wrongly BLOCKED, 11 FAIL rows lack status_reason, one defect is a duplicate and one weak screenshot. The lane is usable once these are corrected. The lane covered only 49 of 165 rows; 116 NOT RUN are budget/carry.
