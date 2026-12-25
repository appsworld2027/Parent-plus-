# Q301f: retest of QA-DEF-14018 (session P301, 25 Dec 2026)

**Build:** `95e21c74f` (`v6/batch-dec24k`, #887), local, fictional data, nothing hosted. **Expected results:** `EXPECTED.md`, committed before the first run.
**Result:** 5 rows: 4 PASS, 1 FAIL. 14018 is fixed. New: QA-DEF-14023 (S4), a small neighbour of it. With this, 14000 to 14022 are all fixed, apart from 14008, kept on purpose.

- On the screens: `ruw-skate` (a week, five classes a day), `rur-5` (gymnastics four and basketball five times a week, two weeks). The other sports and later weeks on the code only.
- The order rules come from the app's own list (`BUILDS_ON`). That list says itself that no sport coach has read it. This test shows that the app keeps to it, not that it is complete.
- Drawing, phonetics and football three times a week, ages 6 to 8, have the same first month as on d7da6230d, with and without a cancelled class. Gymnastics changed once, rightly: a missed "Rolling safely" now comes before the routine.
- NOT RUN: unit, component and browser suites, a real phone, the live preview, seven classes a week. The changed course seeds are applied only in the local database.
