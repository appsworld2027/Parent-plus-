# Q53 round 3: schedule lane (QA R3 Q53)
Target: https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app (Vercel Preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8, MM c29fc28f). Start 2026-12-07 11:50 UTC. Target check: HTTP 200, page title "Coach Plus", sign-in screen (email/password) shown; coach app at "/", parent app at "/parent".

## Accounts created (fictional, e-mails only)
qa-r3-q53-coach@example.test (academy "Fictional R3 Q53 Studio", owner Meera Q53 Test), qa-r3-q53-parent@example.test (Priya Q53 Test, child Ria Test, connected and approved). Guardian placeholder e-mails on students: qa-r3-q53-g-{aarav,kiara,ria,dev}@example.test (contacts only, no accounts). Batches Sunrise Under-10 (instructor Anil Instructor Test) and Saturday U12; students Aarav, Kiara, Ria, Dev Test. Passwords only in driver memory and a 600 file under scratchpad creds/Q53 (not in the repo).

## Scripts (testing/archive/2026-12-07/Q53-r3-schedule/scripts)
lib.mjs, h.mjs (helpers), driver.mjs (long-lived local driver, 127.0.0.1:7953, one browser, persistent coach/parent/second-device pages, runs one module per call), run.sh, login.mjs/setup1-4.mjs (sign-up, batches, students, parent invite and approval), mkc.mjs (create class), a1-a5 (cancel, restore, notices, reminder, parent view), v1/v2 (venue boundaries, rental end 45/46 days), n1-n4 (announcements, valid values, failure), s1/s2/h1-h3 (instructor override, holidays, date boundaries, mark day as holiday and remove), c1/c2 (attendance), d1/d2 (second device), x1/x2 (session ended via 401), tp1-tp10 (teaching path), rec.py and assemble.py (results). Raw output in logs/. Unit: vitest/teaching-path-unit.json (54 passed), vitest/teaching-path-component.json (9 passed).

## Method notes
- Route faults: page.route answering every /rest/v1/rpc/** with 401 {"message":"JWT expired"} to imitate an ended session; route 500 and "fetch then abort" on send_batch_announcement (lost response). The server also hit its own per-batch limit (54000 "Too many messages to this batch") after 10 posts in an hour, which limited retry tests.
- A page reload keeps the session in this build; second-device checks used a fresh context (desktop 1280x800) with a fresh sign-in.
- Read-only SQL (logs/RUN_LOG_sql.md): own academy 1b1f2668-05c3-4d97-9aa0-643d342902a5 only; class_sessions, batch_announcements, announcement_deliveries, academy_holidays, attendance, batch_teaching_paths.
- Sign-ins: coach 4, parent 2, second device 1; no 429 seen.
- Browser crashed once mid-run (Chrome process closed); driver restarted, data unaffected.

## Not covered and why
See results.csv: rows not reached are NOT RUN "round 3 budget: not reached by Q53" (context budget of this agent ended before the big-academy performance rows, the clock-shift localization rows, layout/keyboard sweeps, concurrency and make-up/repeating/venue journeys were run). Carry rows are NOT RUN with their reason. No big-academy credentials were used.

## Security probes
scripts/sec1.mjs: parent token and anon key against seven schedule/teaching-path RPCs on my own academy ids: parent 403 Not available / Class unavailable, anon 401 permission denied; owner venue note 5000 chars 400 Too long (see logs/sec1.log). Venue note restored to 'Community hall (fictional)'.

## Counts
See results.csv (computed by scripts/assemble.py): the final summary of this lane lists PASS/FAIL/BLOCKED/NOT RUN.
