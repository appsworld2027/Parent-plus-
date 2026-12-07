# Q51 fix retest 4 (QA orchestrator Q18)
Branch `qa/q18-retest-4`, parent `ccr-864109a0-wy4gpp`, starting SHA a7eb3e37. Run 7 Dec 2026, 05:40 to 06:45 UTC. Backend parentplus-dev (zcgcnycnanqkbdlwojln). Results: `results.csv`.

## Targets
- First target MM/development 79a8da5d = dpl_C828PjRvEvwbgHXYoP3f9m1NAV1N (alias verified at 05:40Z). While the preliminary run was going, MM/development moved (39872f0b, 21ded6cf, 0903a7aa deployed 05:52 to 06:04Z) and the alias followed, so the preliminary run is not tied to one build. Its screenshots are kept in `screenshots/preliminary-79a8da5d/` (2401, 2601, 2907, 2505, 2507 pre-fix) and are not the final evidence.
- Final target (Q18 extension): MM/development **f8b220b1** = **dpl_CTMHguSdGWPiNkPaN8HgRhSsz1eq** (Vercel status success; alias `parent-plus-varcel-git-mm-development-appsworld2027.vercel.app` verified on it 06:15Z). Every final result was run against that deployment's own URL (`parent-plus-varcel-94b0rwslu-appsworld2027.vercel.app`) so a later alias move cannot change the build.
- Hosted migrations seen: batch_name_guard 1400, visitor_v4 1530, attendance_class_day_guard 2300 (05:19 to 05:24Z), checkin_dismissals 1510 and support_case_no_phone 1520 (05:59Z).

## Accounts (fictional, left in place)
- Final: qa-q51-r0703-coach@example.test (academy "Fictional Clay Studio Q51 r0703", df0b17d2-d024-4307-b2ff-b3d25e8274ff, batch Clay Twins, Ria Test / Aarav Test / Kiara Test, classes 7 Dec 08:00, 09:00, 17:00 and 31 Dec 18:00), qa-q51-r0703-parent@example.test (family "Q51 Test family", child Ria Test, connected to the coach).
- Preliminary: qa-q51-r0702-coach@example.test (academy 652aa6b5-...); qa-q51-r0701-coach@example.test (sign-up only).
- Visitor request on P102's shared page (academy 212e2d71-...): Aarav Test, age 6, Priya, +91 90000 00151, Prefers weekends (submitted twice, stored once). Trial request "Mira Test" (+91 90000 00152) declined in Clay Twins.
- Passwords generated in memory by `scripts/driver.mjs`; never printed or written.

## Method
Playwright with system Chrome, headless. `scripts/driver.mjs` (background, 127.0.0.1:7951) signs up the coach and parent and runs each module in a fresh browser signed in as the named role; extra tabs sign in separately. 429, 500, 401 and abort answers were forced with Playwright routing (stated per row). axe-core 4 run in page for 503. Server facts by read-only SQL (SELECT) only. Run output: `logs/run.log`.

## Not run / blocked
- QA-DEF-2407 coach side (move a page request to Trial requests): BLOCKED, needs the qa-q24-1206a coach login.
- QA-DEF-2407 "Join the waitlist": not seen, the shared page's only batch has seats open.
- QA-DEF-2411 aged "Expired" card: not created (7-day window; ageing needs an SQL write). Cause and refusal copy verified.
- QA-DEF-2802 hosted rate-limit settings: not tested (copy only).
