# Q296 round 1, baseline: does the app give each coach the right thing? (session P296, 24 Dec 2026)

**Build:** `v6/batch-dec24c` @ `f0628f406`. **Expected results:** `testing/v6/w7/smart/expected.ts`, commit 896684838, before the first run.
**Data:** fictional. Functions of the app, and a disposable local Postgres with every migration and candidate except 202612050041 (needs pg_net). The web build was made for the local gateway; nothing hosted was opened.
**Result:** 33 checks: 8 PASS, 20 FAIL (4 of them known and being connected), 5 NOT RUN. New defects 13600 to 13615: 6 S2, 8 S3, 2 S4. No S1.

- Repeat: `npx vitest run -c testing/v6/w7/smart/smart.vitest.mts --root .` (27 courses, about 25 s); browser: `testing/v6/w7/smart/*.probe.ts` with the stack of `testing/v6/w7/README.md`.
- Later weeks were seen by dating the approval back in the local database; the clock stayed real.
- 13601, 13603, 13607, 13609, 13610, 13611, 13613 to 13615 were asked of the app's functions only, not seen in the browser.
- Corrected during the run: the first matrix told the app that a class has no floor, which no coach can say. "No kit" now means Not yet to each question the app asks.
- Kept as written although stricter than needed: SM-17 (true hours) against V6-R-28 (one hour each), noted in row 23; questions marked "never" in expected.ts whose timetable answer is true but not to the point (13610).
- lessons-findings.csv is the raw list of the script. Its SM-04 lines for age "unknown" compare with all ages and are not defects.

**After the round:** `v6/batch-dec24c` @ 63cb0e22e was merged into this branch. It removed `monthForPage`, so the scripts now ask `fourWeeks` with the age alone, as the page does. The evidence here stays that of f0628f406; to repeat it exactly use commit 6358b5f7b.
