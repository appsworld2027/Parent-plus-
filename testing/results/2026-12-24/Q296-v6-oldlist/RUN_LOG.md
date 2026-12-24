# Q296 round 8: the S1 and S2 the report still listed (session P296, 24 Dec 2026)

**Build:** `v6/batch-dec24h` @ `4716ad913`; V6 on, and once more with V6 switched off for the earlier screens. **Expected results:** `testing/v6/w7/smart/expected-oldlist.ts`, commit 74f57f9a8, before the run. **Data:** fictional, local services, nothing hosted.
**Result:** 13 rows: 8 PASS, 3 FAIL, 2 NOT RUN.

- Really open: 13720 (Urdu beside Hindi) and one rest of 13719. New: 13621 (speed, depends on a database setting).
- Why the report listed repaired faults: the verdict stood in "Hosted retest" or in a second table, and `scripts/qa_report.py` reads "Status" of the last table. Only the Status cells were changed; what stood there before is kept behind "before:". No row was removed.
- 13739, 13740 and 13741 are P280's and untouched.
- The local database ran with JIT off for these rows; with it on the names rows take minutes.
- 13621: P125 read `show jit` = off on parentplus-dev (24 Dec), so no harm there today; a server with JIT on would have it. P266 adds `set jit = off` to the function.
