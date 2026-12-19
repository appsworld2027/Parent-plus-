# Q42 run log (Q18 round 2, lane RB3: coach progress, reports, menu)
- Session: `Claude QA | Q42 | Coach progress, reports, menu (R2)` (briefed as Q37; renamed Q42 by Q18 to avoid a clash). Defect prefix QA-DEF-37xx.
- Branch `qa/q18-r2-b3`, parent `ccr-864109a0-wy4gpp` (Q18 integration), starting SHA `b1ff547f`. Purpose: execute the 279 RB3 rows of `testing/archive/2026-12-06/Q18-orchestrator/R2_LANE_ROWS.csv`, P0 first.
- Target: MM/development `df501d016bc8cc68154e77939e5735f4c1d037e6`; preview `dpl_EWbeB35HCjg37HooM7o2tdiR3T8n` https://parent-plus-varcel-nfm3tdm5d-appsworld2027.vercel.app ; backend parentplus-dev. `git diff df501d01 HEAD -- src app supabase` is empty (product code on this branch equals the target).
- Passwords: generated in-process (`scripts/lib.mjs newPassword`) and held only in memory by `scripts/daemon.mjs` (one long-lived Node process that keeps the browser sessions); never written or printed. Storage state was not usable (the app keeps the session outside localStorage).

## Timeline (UTC)
- 15:13 clone, read brief. Vitest started (38 unit files, 23 component files) and the fixture e2e specs on a private port (18137; port 18081 was busy with another lane).
- 15:15 owner `qa-q37-1521-owner@example.test` signed up (setup.mjs); its in-memory password was lost when the process ended, so it is a leftover. 15:16 owner `qa-q37-1530-owner@example.test` signed up through the daemon: academy "Q42 Fictional Art Studio", quick start class "Q42 Art Sunday" today 07:00 IST with Ria Test, Aarav Test, Kiara Test; Meera Test added with guardian Sunita Test, phone 9876500042.
- Extra classes today 09:00, 11:00, 13:00 IST (and an empty class 3 Dec 07:00: enrolment starts today, so past classes have no children). Marks: Aarav absent x4, Meera absent x4, Kiara absent at 07:00, 11:00, 13:00 (present 09:00), Ria present x4.
- 15:22-15:40 hands-on on the first daemon account `qa-q37-1530-owner@example.test` (safety note, photos, parent connect). 15:40 the daemon crashed on a script error, losing the in-memory passwords; rebuilt everything on `qa-q37-1550-owner@example.test` (same academy name, classes 07:00/09:00/11:00/13:00 IST, same marks) and parent `qa-q37-1550-parent@example.test` (family "Q42 Test family", child Ria Test, connected and approved). The daemon now traps uncaught errors.
- 15:40-16:00 child card, monthly report, timeline, second device (1280x800), time zones, web push, teaching path, menu, reports, support.
- Usage-limit pause about 16:00-17:30 (account 5-hour limit); daemon process ended during the pause. 17:37 checkpoint push. 17:40-17:55 WhatsApp hand-off via Trial requests on fresh standalone accounts `qa-q37-1740/1745/1750/1755-owner@example.test` (academy "Q42 Fictional Music Room", class "Q42 Music Monday", child Dev Test; trial requests Ira Test, Om Test, "Anaya & Co #1 🎨").
- 18:00 results, defects, remarks; `scripts/build_results.py` wrote results.csv and the 279 RB3 rows of testing/test-pack/scenarios.csv (other 3416 rows byte-identical).

## Browserless and fixture evidence (executed now at this commit)
- Vitest unit: 36 files, 340/340 passed (`vitest/unit-q37.json`), including disposable-Postgres candidates (safety-notes, teaching-path, web-push, child-cards-db).
- Vitest component: 23 files, 116/116 passed (`vitest/component-q37.json`).
- Fixture Playwright (local dev server on port 18137, `scripts/pw-fixture-18137.config.ts`): 41 tests, 39 passed first run; AP-01 and CT-01/02/03 timed out at 30 s on the cold dev-server start (first test of each worker) and passed on the rerun (7/7) (`e2e/fixture-e2e.json`, `e2e/fixture-e2e-rerun.json`).

## Screens reviewed (REMARKS.csv, 6 categories each)
Coach Today (attendance alerts); Student profile (safety note, photo, child card, monthly report); Post (observation share); Parent Home (timeline, attendance, alerts card); Batch page (teaching path); Batch page (trial requests WhatsApp); Menu root; Reports; Support and safety; Staff and roles; My Class Page; Settings and account.

## Timings, console, network
Today 3.4 s; student profile 8.4 s; parent Home 6-30 s (one transient 500 on get_parent_attendance_sessions, Reference PP-90BJZX-1, recovered); Reports once 18.7 s with "could not be loaded" during a slow period, later 2.5 s; menu rows about 2.5 s. Attendance save at 11:00 took over 4.5 s ("Please wait…"); navigating away left a device draft whose resume correctly said "already recorded on the server". No console errors other than forced failures, the Chrome incognito Push API notice, and aborted requests on navigation.

## Not run (grouped)
- 143 rows NOT RUN "round 2 budget": generic Q7 rows (boundary, concurrency, large data, slow network, recovery, wording) for academy reports, export/closure, check-ins, follow-ups, pilot polish, staff, support, safety indicator, W5 extras, V3 menu; DB-inspection X-rows (need SQL with the QA secret); P2 rows; month-end/year-end time rows.
- Time-boundary rows (23:59/00:01 IST, month/year end): faking the clock hours ahead leaves the coach Today stuck loading; only the device-zone part was checked (Pacific/Kiritimati, America/New_York at 00:05 IST): academy zone followed.
- Web push subscribe rows BLOCKED: Playwright contexts are incognito and Chrome has no Push API there.

## Leftover fictional data (parentplus-dev; kept per founder decision 6 Dec)
- Coach accounts: qa-q37-1521-owner, qa-q37-1530-owner, qa-q37-1550-owner (academy "Q42 Fictional Art Studio" each; 1521 has class only), qa-q37-1740/1745/1750/1755-owner (academy "Q42 Fictional Music Room") — all @example.test; passwords were never stored, so these accounts cannot be signed into again.
- Parent accounts: qa-q37-1530-parent, qa-q37-1550-parent @example.test (family "Q42 Test family", child Ria Test, connected to the Ria Test student of the matching coach).
- Students Ria Test, Aarav Test, Kiara Test, Meera Test (guardian Sunita Test, 9876500042, qa-q37-1530-guardian@example.test) per Art Studio academy; Dev Test per Music Room academy; batches "Q42 Art Sunday", "Q42 Music Monday"; classes 6 Dec 07:00/09:00/11:00/13:00 IST (+3 Dec 07:00 on 1530) with attendance and one correction; observations and parent-shared feedback for Ria; approved child cards (Ria, Kiara) and one sent card; teaching path v1/v2 approved and shared; student photos (Ria, Kiara on 1530; Ria on 1550); safety notes for Ria; trial requests Ira Test, Om Test, "Anaya & Co #1 🎨" (proposed time) per Music Room academy.
