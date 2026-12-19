# Q55 coachcore independent review (round 3)

Reviewer verdict: PARTIAL. Lane commit reviewed: 6688a21a on qa/round-3. Target as fixed for the round (Preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8, MM c29fc28f). Own fictional accounts qa-r3-q55-review-coach and qa-r3-q55-review-parent, academy "Fictional R3 Q55-review Studio"; passwords only in the scratchpad creds folder. Read-only SQL not used.

## Check 1: completeness and format
| Item | Result |
|---|---|
| Lines in results.csv vs list | 175 vs 175, same ids, no duplicates |
| Statuses | only PASS 28, FAIL 12, BLOCKED 7, NOT RUN 128; none invalid |
| Non-PASS without specific reason | 0 |
| PASS rows needing screenshot with no file named for the test id | 0 |
| NOT RUN rows | 120 "round 3 budget" and 8 carry rows (the 8 are kind notrun-carry in the list); RUN_LOG confirms the budget overrun |
| NOT APPLICABLE rows | 0 |
| Weak spots | 25 P0 rows were left NOT RUN for budget while P1 rows were run (e.g. core-academy-onboarding-X-010, end-of-day-queue-X-002). followups-SC-009 is PASS but is also listed as the test of QA-DEF-5503 in DEFECTS.csv (inconsistent but harmless). |

## Check 2: evidence audit (screenshots opened: 20 lane images + 6 of mine)
Lane images opened: md5--after-retry, core-class-media-X-003--01, kind-checkins-SC-007-V2--01 and --02, followups-SC-009--02, core-feedback-observations-X-003--01, core-class-media-X-002--01, X-002--02, md3--after-upload, X-022--01, X-034--02, X-008--01, followups-SC-006--01, SC-010--01, SC-011--01, checkins-reports-settings-SC-001--01, SC-009--01, coach-w1-voice-feedback-V4-S-21--01.
| Image | Shows what the lane claims? |
|---|---|
| Defect images 5501, 5502, 5503, 5504 | yes |
| followups SC-006, SC-010, SC-011, checkins SC-001, SC-009, V4-S-21, X-022, X-008 | yes |
| core-class-media-X-002--01-ria-photo-saved | NO: shows frozen panel, Saved class media (0), "Upload not confirmed"; the claim (photo saved, listed) is supported only by md3--after-upload.png (Saved class media (1)) |
| core-class-media-X-002--02-aarav-consent-recorded | weak: shows the form with the confirm box unticked and Save disabled, not a saved record |
| core-class-media-X-034--02-signed-link-fetch | not a fetch: shows parent Home; the 200/400 evidence is only in logs/X-034-url-probe.txt |

## Check 3: re-execution (14 rows run by me on the same target, 390x844 Chrome, Asia/Kolkata)
Screenshots: review/screenshots/<test_id>--R<NN>-<step>.png. Details per row are in REVIEW_CHECKS.csv.
| Group | Rows | Result |
|---|---|---|
| P0 PASS | core-feedback-observations-X-006, kind-checkins-V4-S-37, core-feedback-observations-X-002, core-feedback-observations-X-020, core-class-media-X-002 (coach path only) | all CONFIRMED |
| Other PASS | core-class-media-X-005, followups-SC-002, SC-006, SC-009 | CONFIRMED |
| FAIL with new defects | core-class-media-X-003, X-004 (5501), kind-checkins-SC-007-V2 (5502), core-feedback-observations-X-003 (5504), followups-SC-003 (3401) | CONFIRMED |
| BLOCKED / NOT RUN | coach-w1-voice-feedback-V4-S-21 reason holds (fake transcriber is on record); core-academy-onboarding-X-010 COULD NOT CHECK (budget reason formally allowed) | as stated |
| Doubtful PASS | core-class-media-X-034 (P0): expected "Access refused" signed out, but the lane's own result says a copied signed link opened signed out and returned the image for 60 s | NOT CONFIRMED, recommend FAIL or oracle decision |
Not re-run: parent-consent 403 path, double-tap on Share, parent withdrawal (X-035), X-021, X-033, X-034 fetches, voice rows.

## Check 4: defect quality
| Defect | Duplicate? | Severity | Reproduces | Suspected file |
|---|---|---|---|---|
| QA-DEF-5501 | no (new) | S2 is high; reload clears it and no data is lost; S3 suggested | yes (gif, 0-byte jpg) | plausible (pending state set before the file check) |
| QA-DEF-5502 | no (QA-DEF-2606 is a different count issue) | S3 ok | yes | plausible |
| QA-DEF-5503 | YES: QA-DEF-2204 already records "200 open already" on a failed add (offline); 5503 is the same message from an aborted request | S4 ok | yes | src/followups/rules.ts plausible |
| QA-DEF-5504 | no (new) | S4 ok | yes | src/observations plausible, not verified |

## Check 5: scope and secrets
| Check | Result |
|---|---|
| Lane commits 2d010326, a3f09682, 6688a21a touch only testing/archive/2026-12-07/Q55-r3-coachcore/ | yes |
| Secret grep on the lane folder | nothing found (driver.mjs generates passwords in memory only) |
| Commit trailer | Sonnet 5.5 lines, as the lane stated |

## Verdict
PARTIAL. No hidden false PASS was found, and checks 1, 2 (one P0 evidence image does not match its claim) and 5 are otherwise sound. Corrections needed: core-class-media-X-034 should not be a plain PASS; QA-DEF-5503 should be recorded as a repeat of QA-DEF-2204; replace the X-002 screenshot with the Saved class media (1) image; consider S3 for QA-DEF-5501.
