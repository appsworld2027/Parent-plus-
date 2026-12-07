# Q54 R3 attendance run log

Target: https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app (Vercel preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8, MM c29fc28f), HTTP 200, title "Coach Plus", sign-in reachable. Backend parentplus-dev (zcgcnycnanqkbdlwojln), fictional data only. Start 2026-12-07 11:50 UTC.

## Result
180 input rows, one line each in results.csv: 52 PASS, 19 FAIL, 4 BLOCKED, 105 NOT RUN, 0 NOT APPLICABLE.

## Accounts created (e-mail only)
- qa-r3-q54-coach@example.test (coach, own academy)
- qa-r3-q54-coach2@example.test (second academy, isolation probes)
- qa-r3-q54-parent@example.test (connected parent, fictional child)
Passwords are held only under the scratchpad creds folder, never in the repository.

## Method
- Playwright with system Chrome, 390x844, Asia/Kolkata, en-IN, driven by a local HTTP driver (scripts/driver.mjs, scripts/_run.sh). One module per experiment in scripts/ (e*, s*, d*, t*, f*, pr*, ra*, lv*, sc*, v1, sec*, se*, ax*, kb1, ob1, lr*, cc*, b*, ap*).
- Faults injected with page.route (500, 401, abort, lost response via route.fetch then abort, delay) and CDP network emulation. axe-core injected from the repo's node_modules.
- REST and RPC probes with the page's own tokens (anon, other academy, parent): logs/sec1.out, logs/sec2.out.
- Read-only SQL (SELECT only, own ids): logs/sql.md.
- Results recorded with scripts/rec.py into logs/res.jsonl; scripts/finalize.py builds results.csv. Screenshots in screenshots/ named <test_id>--<step>.png.
- Unit and component suites run for reference: vitest/unit.json, vitest/component.json.
- Large academy: writes only to "Q44 Big Batch 03"; nothing archived, deleted or bulk-changed.

## New defects
- QA-DEF-5401: the losing device in a save race is not told the class changed.
- QA-DEF-5402: an ended session gives generic retry messages and no sign-in prompt (same symptom as QA-DEF-3801 on other screens).
- QA-DEF-5403: restore after a lost response never reconciles.
- QA-DEF-5404: silent input truncation (age 1000 to 100, name 101 to 100, reason 305 to 300).

## Rechecks
- QA-DEF-2601 (attendance on a not-yet-started class) stays fixed.
- QA-DEF-4101 (500-student roster does not load) confirmed still present; dependent rows not run.

## Not covered (105 NOT RUN, 4 BLOCKED)
- Rows needing a first-time participant, a physical phone or a screen reader.
- Rows needing the 500-student roster (QA-DEF-4101).
- SC-002 and SC-013: cancelled or 30-day-old classes cannot be created with marks (BLOCKED).
- SC-008: no assistant account (BLOCKED).
- pause-resume-SC-030: invoice part needs a fee run (BLOCKED).
- Late-result race (smart-attendance-defaults-SC-004): not reproducible.
- Remaining rows not reached within the context budget: NOT RUN with the reason given in results.csv.

## Observations
logs/console-observability.txt holds console and network observations; REMARKS.csv has 15 remarks (for example a single unexplained save hang after double-click plus Enter that did not reproduce).
