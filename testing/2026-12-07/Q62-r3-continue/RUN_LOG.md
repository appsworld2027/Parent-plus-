# Q62 round 3 continue (QA R3 Q62)
Start: 2026-12-07 14:11 UTC (load average 10.8 at start; shared host). Target https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app (Vercel Preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8, MM c29fc28f): HTTP 200 on GET /, page title "Coach Plus", sign-in screen shown.

## Second session (continues after the first, which ended with 3 results)
Start: 2026-12-07 16:44 UTC, load average 1.81. Re-check: HTTP 200, title "Coach Plus".

## Result counts (63 rows, one line each in results.csv)
PASS 22 | FAIL 14 | BLOCKED 1 | NOT APPLICABLE 0 | NOT RUN 26 (round 3 budget: not reached by Q62; the shared host clock jumped about 5.5 hours during one long wait, so the 3.5 hour budget ended with the rows listed as NOT RUN untouched, including the big-academy performance rows, Q52's push, support, export, closure and sign-up rows, real-midnight announcement rows).
Defects: DEFECTS.csv QA-DEF-6201 to 6207 (7 new, Open). REMARKS.csv 13 remarks. Existing known ids seen: QA-DEF-2210 (focus lost to page root after save).

## Accounts used (e-mails only)
qa-r3-q62-coach@example.test (owner, Fictional R3 Q62 Studio), qa-r3-q62-parent@example.test (parent app, family set up). Sign-ins in the second session: coach about 12 (clock tests, restarts, second device), parent 1; no 429 seen. No account was closed or deleted.

## Scripts (scripts/)
driver.mjs, lib.mjs, h.mjs, run.sh (long-lived local driver on 127.0.0.1:7962; passwords only in memory and a 600 file outside the repo). t1/t2/t3 (page.clock midnight crossings with New York, Los Angeles and London device time zones: 6/7 Dec, 24/25 Dec, 30 Nov/1 Dec, 31 Dec/1 Jan), ui1/ui6 (day states), hol1/hol2 (holidays), f1 to f5 (cancel/holiday failures and lost responses), r1 to r3 (reminders), at2 (attendance lost response), rp3/ng1 (boundary and negative), cc0 to cc2 and an1 (two-device concurrency), rec.py and assemble.py (results).

## Method notes
- Route faults: page.route fulfil 500 and fetch-then-abort on cancel_class, post_batch_announcement, save_class_attendance_checked, academy_holidays; reminder text captured with a local fulfil (nothing sent) in the midnight runs. Delays of 8-9 s for loading states.
- page.clock: install at 23:59:30 IST then fastForward 95 s; sign-in before install for the year/month-end runs.
- Read-only SQL: see logs/sql.md (all scoped to academy 227e1005-8ea4-4bbc-864e-b2cd4b8b84fd).
- Data side effects (fictional): classes cancelled on 9, 10, 11, 12 Dec; holidays 25 Dec 2026, 3 Mar and 4 Mar 2027; a Saturday U12 class on 19 Dec; duplicate reminder and announcement rows from the race tests; room 100 characters.
- Prior-session screenshots 01/05/06/08 under the UI-state ids do not show loading (the loading evidence is the 09 file); they are kept but not cited.

## Limits
Headless Chrome only, one measurement each, shared host. Reminder and announcement delivery to a real phone not tested.
