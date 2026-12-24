# Q301: final acceptance of V6-SCR-01 to 27 (session P301, 24 Dec 2026)

**Build:** `v6/integration` @ `ee1d6e378`, built and run here. **Data:** fictional; local services and fixtures, nothing hosted. **Rules used:** the locked prototype, then 05-DECISIONS.md for what may differ.
**Verdict per screen:** 01 PASS · 02 PASS · 03 PASS · 04 PASS · 05 PASS · 06 PASS · 07 PASS · 08 FAIL · 09 PASS · 10 PASS · 11 PASS · 12 PASS · 13 FAIL · 14 PASS · 15 PASS · 16 PASS · 17 PASS · 18 FAIL · 19 PASS · 20 PASS · 21 PASS · 22 PASS · 23 PASS · 24 PASS · 25 PASS · 26 PASS · 27 PASS
**24 of 27 PASS, 3 FAIL (08, 13, 18), each on one fault of severity 3.** No S1, no S2. Defects 14000 to 14011: three S3, nine S4.

- How: `ruq-side` (27 screens x 4 subjects beside V6), `ruq-stage` (Today, stages 2 to 12), `ruq-layout` (936 looks), `ruq-real`, `ruq-acts`, `ruq-day`, `ruq-inv`, `ruq-link`, `ruq-off`, `ruq-kid`, `ruq-again`, `ruq-app`, `ruq-rest` in `testing/v6/w7/`. Set `Q301_OUT` to a folder with the subfolders they name. Results were read by eye, not only by the script.
- Lists of differences were judged one by one against the decisions. Allowed: names, dates and lessons of the real data, the draft notice, the extra rows on Student and Try this, children by name, the window 22 points higher on the page snapshot.
- The builders' tests run by this session: verify.spec.ts (5 passed) and 18 tests of today, schedule, personalise and welcome (18 passed). `verify.spec.ts` needs the development server; the exported build cannot show V6-SCR-11.
- The database file `202612251400` was left out, because it is not applied on the hosted database either. No names rule was tested here.
- `up.sh` could not load two images from its registry (download limit); the same versions came from Docker Hub.
- My own slips, no faults of the app: the first refused invitation needed Try again; a class moved to before midnight had no children, because they had joined after midnight; `ruq-off` failed at its last line (wrong column) after its pictures were taken.
- NOT RUN: a real phone, the live preview, a screen reader, voice and photo with the real services, the buttons named NOT RUN in RESULTS.csv.
