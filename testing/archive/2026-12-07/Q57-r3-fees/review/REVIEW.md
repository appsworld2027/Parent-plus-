# Q57-review: independent review of the Q57 fees lane (QA round 3)

Reviewer: workflow agent Q57-review, not the lane author. Target: preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8 (MM c29fc28f), parentplus-dev. Own fictional accounts: qa-r3-q57-review-coach@example.test (academy "Fictional R3 Q57-review Studio", batch Clay Review, students Nia Test and Omi Test, Dec 2026 invoices). Passwords stayed in /tmp scratch files, none printed or committed. No SQL was needed. Browser: Playwright, /usr/bin/google-chrome headless, 390x844, Asia/Kolkata (Los Angeles device zone with a shifted clock for the date-boundary rows).

Verdict: **PARTIAL**. No P0 PASS was shown false by re-execution, but one P0 PASS is not honest as written, four of eight new defects duplicate register entries, and one NOT RUN reason does not hold.

## Check 1: completeness and format
| Item | Result |
|---|---|
| Lines in results.csv vs list | 170 = 170, same ids, no duplicates |
| Statuses outside the five allowed | 0 |
| Non-PASS without a specific reason | 0 |
| needs_screenshot=yes PASS without a file starting with the test_id | 0 |
| Cited evidence paths that do not exist | 0 of 288 |
| NOT RUN rows | 37, all labelled carry or "round 3 budget"; the budget reason is doubtful (RUN_LOG says the lane stopped about 14:10 UTC, over an hour early); P0 row coach-plus-week-fees-unwell-X-039 was runnable |
| NOT APPLICABLE | 1 (CP11.1-H), cites AGENTS.md A8, which says child content is in-app only: holds |
| Other | academy-reports-SC-006 is PASS yet carries defect QA-DEF-5702; fee-reminders-X-006 (P0 PASS) links open QA-DEF-4001 |

## Check 2: evidence audit (17 lane screenshots opened)
Defect screenshots (8): 5701 matches; 5702 shows the menu scrolled so the Reports line and the report screen are not visible (weak); 5703 shows a saved message but not the earlier saved future version (weak); 5704 matches (Kiara, no phone message); 5705 is a REST text dump that matches; 5706 matches; 5707 matches the wording; 5708 matches.
PASS screenshots (9): X-033 cancel-500, X-056 preview (shows only 4 upcoming classes, does not itself prove exclusion of a started class), core-fees-X-029 16 Jan 00:01, fee-reminders-X-016 18 Jan 00:01 (shows the invoice, not the level-2 reminder text), needs-you X-010 11 Jan 00:01 (card with "fees overdue" not visible, below the fold), fee-reminders-X-012 error, monthly-progress-report-X-011 named errors, X-053 per class 7 x 200 = 1,400, X-061 parent notice, fee-receipts-X-012 (IST stamp with LA device). All support the claim except where noted; the weak ones were re-executed in check 3.

## Check 3: independent re-execution (screenshots in review/screenshots, scripts in review/scripts)
| Row | Priority | Lane | Mine | Verdict |
|---|---|---|---|---|
| core-fees-X-029 | P0 | PASS | date 15 Jan at 23:59 IST, 16 Jan at 00:01 IST | CONFIRMED |
| fee-reminders-X-012 | P0 | PASS | named error with reference, recovers; button is "Refresh fees" not "Retry" | CONFIRMED (minor wording) |
| monthly-progress-report-X-011 | P0 | PASS | named error under forced 500 | CONFIRMED |
| needs-you-fees-overdue-X-010 | P0 | PASS | no overdue at 10 Dec 23:59, "2 fees overdue" Rs 3,000 at 11 Dec 00:01 | CONFIRMED |
| fee-reminders-X-016 | P0 | PASS | overdue flip on Fees; reminder text not re-driven | CONFIRMED (partial) |
| coach-plus-week-fees-unwell-X-053 | P0 | PASS | 334/333/333, 10 percent from second child | CONFIRMED (cancelled-class leg not re-run) |
| coach-plus-week-fees-unwell-FP-02, FP-05 | P1 | PASS | 1,600 / 1,800; invalid inputs refused plainly | CONFIRMED |
| coach-w3-money-SC-002 | P1 | PASS | bad UPI ids and empty payee refused | CONFIRMED |
| academy-reports-SC-003 | P1 | PASS | "No classes were scheduled this month." | CONFIRMED |
| M2-41-SC-037 | P1 | PASS | "2 fees overdue" | CONFIRMED |
| core-fees-X-005 (QA-DEF-5701) | P1 | BLOCKED | retap stuck loading after 25 s | CONFIRMED |
| academy-reports-SC-006 (5702) | P1 | PASS | defect real | NOT CONFIRMED (status) |
| CP10.5-H, CP10.5-B (5703) | P1 | FAIL, BLOCKED | no list, no due day, no discount field | CONFIRMED |
| CP10.5-N (5703) | P1 | FAIL | past refused; "earlier than saved future version" is not wrong by the row text; discount untestable | NOT CONFIRMED (recommend BLOCKED) |
| fee-reminders-X-003 (5704) | P0 | FAIL | +1000000 saved silently | CONFIRMED |
| core-fees-X-026 (5706) | P1 | FAIL | generic "could not be confirmed" under 401 | CONFIRMED |
| coach-w3-money-SC-021 (5708) | P1 | PASS | duplicate day gives generic Not saved | CONFIRMED |
| coach-plus-week-fees-unwell-X-022 | P0 | BLOCKED | no unwell note field | CONFIRMED |
| coach-plus-week-fees-unwell-X-039 | P0 | NOT RUN | reason "budget" does not hold | NOT CONFIRMED |
| monthly-progress-report-X-014 (5707) | P0 | PASS | no cancel step exists; the lane reason admits it | NOT CONFIRMED (recommend BLOCKED) |

Not re-run: fees-v3-SC-015 / QA-DEF-5705 (needs a sniffed token; judged from the REST output screenshot).

## Check 4: defect quality
| Defect | Duplicate of register | Severity | Steps / file |
|---|---|---|---|
| 5701 | none found | S3 fair | reproduced; FeesScreen month chip handler plausible |
| 5702 | **QA-DEF-2905** (Reports shows only attendance) | S3 | menu copy is src/ui/menuRows.ts:13, not src/reports |
| 5703 | none; but the "earlier than a saved future version" part is not a defect by the row text | S3 fair for missing list, due-day, discount | reproduced |
| 5704 | **mostly QA-DEF-4001**; new part is only the downstream message | S3 vs S4 of 4001: S4 | reproduced |
| 5705 | none | S4 | not re-run |
| 5706 | **QA-DEF-3801** (ended session shows generic could not be confirmed) | S3 | reproduced with a stubbed 401, not a real expiry |
| 5707 | **QA-DEF-3702** (same wording although linked) | S4 | wording matches |
| 5708 | close to **QA-DEF-3503** (generic "Not saved. Refresh and try again.") | S4 | reproduced |

## Check 5: scope and secrets
Lane commits (git log --grep "QA R3 Q57 ") touch only testing/archive/2026-12-07/Q57-r3-fees/. the secret grep (tokens, service keys, password fields, big-academy marker) in the lane folder found nothing.

## Rows to correct
- academy-reports-SC-006: PASS to FAIL, issue QA-DEF-2905.
- monthly-progress-report-X-014: P0 PASS to BLOCKED (no cancel step); issue QA-DEF-3702 instead of 5707.
- coach-plus-week-fees-unwell-CP10.5-N: FAIL to BLOCKED (no discount field); trim 5703.
- coach-plus-week-fees-unwell-X-039: fix the NOT RUN reason or run it.
- Withdraw or relink as duplicates: 5702, 5706, 5707, 5708 (and 5704 into 4001).
