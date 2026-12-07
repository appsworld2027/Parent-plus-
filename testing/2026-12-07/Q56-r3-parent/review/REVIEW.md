# Q56 parent lane: independent review (Q56-review)

Reviewer: Q56-review (fresh agent, not the lane author). Target: Vercel Preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8 (MM c29fc28f), parentplus-dev, fictional data. Lane commit ba23c1c6; folder state read at origin/qa/round-3. Own accounts: qa-r3-q56-review-coach / -parent / -coach2 @example.test (passwords kept outside the repository).

**Verdict: PARTIAL.** No false PASS on a re-executed P0 row. One new defect (QA-DEF-5603) did not reproduce, one P0 PASS row has evidence that does not show the claim, and the "round 3 budget" NOT RUN reason is untrue. The lane is usable once the listed rows are corrected.

## Check 1: completeness and format
| Item | Result |
|---|---|
| Lines vs list | 210 = 210, no duplicates, none missing or extra |
| Status values | Only PASS/FAIL/BLOCKED/NOT RUN used (NOT APPLICABLE: 0 rows, so no decision to check) |
| needs_screenshot=yes PASS without screenshot | 0. Every named file exists and starts with its test_id (12 rows use a `--01-shared-evidence.png` copy of another row's screenshot, disclosed in tester_evidence) |
| Non-PASS reasons | 8 FAIL rows have status_reason "see actual_result" (X-025, X-024, X-001, X-011, X-141, X-206, X-222, X-226): weak but the detail is in actual_result. X-017 and X-029 evidence use shorthand paths (`--02-tab-B.png`) |
| NOT RUN | 10 carry rows are valid. 13 "round 3 budget: not reached by Q56" rows are not valid: the lane stopped about 13:05Z with 2h15m left; child-card-SC-B5-5 has kind blocked but status NOT RUN |
| Text inconsistency | results.csv, RUN_LOG and the lane summary say QA-DEF-5601 is "without an accessible name"; the divs do have aria-labels, the true defect (DEFECTS.csv) is missing aria-checked |

## Check 2: evidence audit (22 screenshots opened)
Defect shots: 5601 X-017 card-axe, 5603 X-024 --02 and --03, 5604 X-001 welcome, 5605 X-141, 5606 X-029 tab-A and tab-B. PASS shots: X-009 attendance-500, X-013 B, X-008 B (parent), X-401 1280 after-save, SC-006, CP9.1-B, parent-reactions-X-016 focus, X-204 msg-1001, parent-attendance-X-020 shared, parent-quick-signals-X-025 shared, X-018 parent feedback, X-024 parent-after-edit.
| Finding | Rows |
|---|---|
| Matches claim | X-009, X-013, X-008, X-401, CP9.1-B, reactions X-016, X-001, X-141, X-024 error shot |
| Does not show the claim | child-progress-timeline-SC-006 (blank page below the chips); parent-attendance-X-020 (P0, loading spinner only); X-204 msg-1001 (cannot see 1001 characters, shows an old error); X-017 card-axe (card preview, no skills block); X-029 tab-A/B (both only "Sent in the app", no duplicate visible); X-024 --02 (parent card shown is a different note) |

## Check 3: independent re-execution (19 rows, screenshots in review/screenshots/<test_id>--R01-*.png)
See REVIEW_CHECKS.csv. P0 PASS: X-009, X-013, parent X-008, X-401, timeline X-018, reactions X-023 (6 of 6 confirmed). Other PASS: reactions X-017, quick-signals X-028, timeline SC-006 (behaviour yes, screenshot no), child-card CP9.1-B (4 features). FAIL rows: X-017/5601, X-025/5602, X-029/5606, X-001/5604, X-141/5605 confirmed; X-024/5603 NOT CONFIRMED. Reason checks: parent-prd-trace-X-120 BLOCKED holds (PRD_STATUS_MAP P5.3 Partial, coach side only); child-card-SC-B5-5 NOT RUN does not hold. Also parent-attendance-X-020 audited by screenshot only.

Method: Playwright, /usr/bin/google-chrome headless, 390x844 (320x568 for X-401), Asia/Kolkata or America/New_York with fake clock for date rows, route faults for X-009, axe-core wcag2a/2aa, in-page REST calls with my own parent token (react_to_feedback with my own handoff id, one rejected write; reads of my own parent_feedback_handoffs). No SQL tool used.

## Check 4: defect quality
| Defect | Sev | Duplicate? | Reproduces | Notes |
|---|---|---|---|---|
| 5601 | S3 | Same family as 2205 (role without aria-checked), different control; keep, cross-reference | Yes | Wording error in results.csv; suspected file plausible |
| 5602 | S3 | No | Yes (400 23514 shows handoff, user and academy ids) | Severity S3 fair (own ids only, no cross-user data seen) |
| 5603 | S3 | No | No (two attempts re-shared revision 2 fine, parent sees both revisions) | Lane error screenshot exists; conditions unknown (lane had three notes and a different order). Downgrade to unconfirmed |
| 5604 | S3 | No (PRD gaps); mixes five PRD rows | Yes (welcome has no invitation path) | One defect for five unbuilt-control rows; acceptable but broad |
| 5605 | S3 | No | Yes | OK |
| 5606 | S3 | Not 3601 (retry duplicate) | Yes (two handoffs, same snapshot, different observation and request ids; parent saw 4 updates) | Lane evidence is missing: its sql-handoffs.txt shows 3 rows one per observation and its screenshots show no duplicate. Add proof |

## Check 5: scope and secrets
Lane commits (bccc0f1b, 0ed2e3f1, 926471a0, e537fe1c, ba23c1c6) touch only testing/2026-12-07/Q56-r3-parent/. Secret grep over the lane folder (eyJ..., sb_secret_, "password":, R3big, R3 token pattern): no hits. Clean. Process note: the lane used `pkill -f driver.mjs` once (may have stopped another lane's process), disclosed.

## Rows to correct
1. child-progress-timeline-X-024: FAIL -> BLOCKED (not reproducible); withdraw or re-document QA-DEF-5603 until conditions are found.
2. parent-attendance-X-020 (P0): evidence invalid; re-capture screenshot (keep PASS only if the journey is shown).
3. child-progress-timeline-SC-006: keep PASS, replace the blank screenshot.
4. child-card-SC-B5-5 and the 12 other "not reached" NOT RUN rows: reason untrue; run them in a continuation lane.
5. QA-DEF-5606: add duplicate-handoff proof; fix 5601 wording.
