# Q280 round 6: second retest (session P280, 23 Dec 2026)

**Build:** `v6/integration` @ `00210f3ce`, web, 390 x 812, Chromium. **Data:** fictional; a new local database: 210 SQL files in name order and 28 course files, no error. Left out: 202612050041 (needs pg_net) and 202612231910 (superseded, never to be applied). Nothing hosted was touched.
**Lanes:** RTC children, Families, safety card, ages and courses · RTD opening, Back, loading and error states.

Result: 75 checks, 31 PASS, 34 FAIL, 9 NOT RUN, 1 NOT APPLICABLE. 14 new defects: 1 S1, 3 S2, 6 S3, 4 S4.

- The S1 (13497) needs two devices or tabs of the owner. No V6 screen opens the card on this commit; the tester pointed another door at it in the browser. The earlier roster screen uses the same code.
- 13500 and the other findings on held courses come from a script and from reading the code: no course is held on this commit.
- NOT RUN: the Android app and its Back key, V6 switched off (that build was not running), accessibility (#788), class names in the parent app (#797), 13486, the 27 new courses, wording rows 13425 to 13430 (their words are unchanged here).
