# Q60 coachpage, round 3 (7 Dec 2026)

Target check: https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app served the Coach app (sign-in screen, then Today after sign-in) in headless Chrome; build dpl_9wmCyTye51F1PVqx1tZukrua6yo8 (MM c29fc28f). Start of this continuation: 2026-12-07 16:27 UTC (an earlier attempt of this lane stopped at a usage limit; its screenshots and logs under screenshots/ and logs/ were re-read and reused only where they show the outcome).

Accounts (e-mail only): qa-r3-shared2-coach@example.test (provided Verified coach, academy "Fictional R3 Shared Studio Two"); qa-r3-q60-new1@example.test (own coach, academy "Fictional R3 Q60 Studio", used for quick start validation). Students on the shared coach are first names only (Aarav, Dev, Esha, Farid, Kiara, Li Wei, Ria) plus one student named "Pottery" added to test the shared-page warning.

Counts (results.csv, 225 rows): PASS 98, FAIL 4, BLOCKED 41, NOT APPLICABLE 5, NOT RUN 77.

Scripts (scripts/): driver.mjs (long-lived local driver, one sign-in per role), lib.mjs/cpl.mjs/hh.mjs (helpers), cp1-cp7 (coach page field values D-01..D-50, name/address/phone screening, share/stop/reshare, public page checks, fault injection with page.route), att1/kit1-4/n1a-c/upd1 (one-minute class close: attendance, chips, save failures, update text), qs1-3 (quick start validation, failure and retry), a11y1 (axe, widths 320/390/768/1440, 200% zoom, tab order, Today spotlight), f1-f5 (Enter activation, forced colors, restyle colours, spotlight keyboard, coach page Off state), share1.mjs (confirmed there is no WhatsApp share), vrender.mjs (renders executed vitest lines into screenshots for logic-level rows), build_results.py (assembles results.csv).

Fault injection with page.route: save_coach_page 500, 401, abort after server saved (lost response); unpublish_coach_page 500; get_my_coach_page 503 and 6 s delay; batches upsert fault and roster 503 on quick start; last-note lookup and observation save faults on the kit.

Read-only SQL (project zcgcnycnanqkbdlwojln, SELECT only): observations of the two Q60 academies grouped by note text (confirms the exact sentences for the five chips and the combined note); students/enrolments of the shared academy (8 students, none archived, one enrolment each except "Pottery"); coach_pages columns, coach page function names, orphan observations count (0).

Vitest runs saved in vitest/: tests/spotlight (22 pass), class-share (23), coach-page (70), quick-start (16), class-safety (2); component Spotlight (4), ClassCloseKit (3 + 19), QuickStartGate (3), QuickStart.defects (4), Plus4Cards (15). Rows backed only by these have screenshots of the rendered test output named *--90-vitest-output.png.

Decisions: class share WhatsApp rows (SC-037, 039, 041, 042, 043) are NOT APPLICABLE: AGENTS.md A8 and the build text "Class updates stay inside the app. They are not sent to WhatsApp."; V2 rows (prototype targets) are BLOCKED because the build is the original design; clock rows (23:59, month end) BLOCKED because the hosted date cannot be controlled.

Not covered and why: 77 rows NOT RUN, mostly "round 3 budget: not reached by Q60" (two-tab concurrency, session expiry on the kit, offline, 500-student performance on the big academy, old-data rows, safety-card rows CP2.2/CP7.2, batch info sheet CP8.x, restyle Q7 generic rows, Parent Aurora parity) plus carry rows (first-time participant, real phone, Safari/Firefox, real screen reader).

Limits and caveats: the coach page of the shared coach was left Off with a saved draft (a keyboard-flow attempt stopped it and a later check run did not register unicode saves for Age/Area/Price; see QA-DEF-6005 and rows X-013, X-017, X-021, X-038 BLOCKED as inconclusive). No data was deleted. Passwords were kept only in files under the lane creds folder outside the repository.
