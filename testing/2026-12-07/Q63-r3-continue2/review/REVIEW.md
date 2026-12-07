# Q63-review of lane Q63 (continue2), QA round 3

Target: Vercel Preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8 (MM c29fc28f), fictional data. Lane pushed commit 4661611d. Own account: qa-r3-q63-review-coach@example.test, academy "Fictional R3 Q63-review Studio" (batches Review Sunrise with instructor, Review Saturday, students Aarav and Ria Review Test). Password kept only under the scratchpad creds dir. Browser: Playwright, /usr/bin/google-chrome headless, 390x844, Asia/Kolkata. Scripts and logs are in review/scripts and review/logs; screenshots in review/screenshots.

Verdict: PARTIAL. Every re-executed behaviour was confirmed (no false PASS, none of the lane's new defects was refuted), but check 1 and check 2 are not clean: evidence images are wrong for some rows.

## Check 1 completeness and format
| Item | Result |
|---|---|
| results.csv lines vs list | 56 = 56, ids identical, no duplicates |
| Statuses | only PASS 43, FAIL 7, BLOCKED 1, NOT RUN 5 |
| Non-PASS reasons | all specific |
| NOT RUN rows | 5, all carry/budget rows (lane csv "continue Q53 notrun") |
| NOT APPLICABLE | none |
| needs_screenshot=yes PASS without a screenshot named for the test_id | 4: makeup-classes-Q7-003, makeup-classes-Q7-004, makeup-classes-SC-011, repeating-classes-Q7-007 (they cite images saved under other test ids) |

## Check 2 evidence audit (16 lane screenshots opened)
Matching the claim: repeating SC-008 partial failure (double full stop), venue SC-010 history ("Last 1 moves"), teaching-path X-017 load failed, class-instructor X-013, makeup V4-S-35 and CP11.4-B, makeup SC-007, class-instructor X-018, repeating SC-005, venue SC-008 history load failed, teaching-path X-025 (320 px).
Not matching: teaching-path-X-014--01-share-failed.png and teaching-path-SC-039--01-share-failed.png (same roster image, no failure message visible), teaching-path-X-016--01-approve-session-ended.png (roster again; this is the screenshot of defect QA-DEF-6304), teaching-path-SC-012--02-approved.png (roster, not the approved path). The page was not scrolled to the Teaching path card before the shot. The text claims are supported by lane logs and by my own re-run, so these are evidence defects, not wrong statuses. Peek and setup images are not test evidence.

## Check 3 independent re-execution (11 rows run, 2 reasons judged, 2 rows log-checked only)
| Row | Lane | My result |
|---|---|---|
| teaching-path-X-014 (P0) | PASS | CONFIRMED: 500 then still-500 retry then success, texts as claimed (my image shows the message) |
| class-instructor-X-018 | PASS | CONFIRMED |
| repeating-classes-SC-005 | PASS | CONFIRMED (12 classes) |
| repeating-classes-SC-004 | PASS | CONFIRMED (13 weeks refused) |
| makeup-classes-SC-007 | PASS | CONFIRMED (error, Try again recovers) |
| venue-reschedule-history-SC-008 | PASS | CONFIRMED |
| repeating-classes-SC-008 / Q7-006 (QA-DEF-6302) | FAIL | CONFIRMED |
| venue-reschedule-history-Q7-004 (6303) | FAIL | CONFIRMED |
| teaching-path-X-016 / X-028 (6304) | FAIL | CONFIRMED |
| teaching-path-X-017 (6305) | FAIL | CONFIRMED |
| class-instructor-X-013 (6306) | FAIL | CONFIRMED |
| makeup-classes-V4-S-35, CP11.4-B (6301) | FAIL | COULD NOT CHECK (needs a linked parent and parent-token calls); lane log m5.log and the spec wording are consistent with the defect |
| makeup-classes-SC-012 | BLOCKED | reason holds (no parent make-up screen in src) |
| teaching-path-X-018 | NOT RUN | reason holds (carry/budget) |

Only one P0 PASS row exists in the list (X-014); the other two P0 rows are FAIL.

## Check 4 defect quality
No QA-DEF-6301..6306 in QA_SESSION_STATE.md. Severity plausible. 6304 is thematically close to QA-DEF-5302 and 3406 but on the teaching path card, so a separate entry is acceptable. 6303 suspected file is really src/classes/VenueCards.tsx:56; 6302 src/classes/repeat.ts:69 is right. Steps reproduce.

## Check 5 scope and secrets
Lane commits touch only the lane folder. Secret grep clean.

## Fixes needed for the lane
Re-take screenshots of teaching-path X-014, SC-039, SC-012, X-016 scrolled to the Teaching path card; copy or take images named for makeup-classes-Q7-003, Q7-004, SC-011 and repeating-classes-Q7-007.
