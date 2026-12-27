# Q301b: two whole weeks, Monday 28 December to Monday 4 January (session P301, 24 Dec 2026)

**Build:** `ee1d6e378`, real local services, fictional data, nothing hosted. **Expected results:** `EXPECTED.md`, committed before the first run.
**Result:** 18 checks: 13 PASS, 3 FAIL, 2 NOT RUN. New: 14012 (S2), 14013 and 14014 (S3), 14015 to 14017 (S4).

- What holds: next class, counts, marks, lesson and week were true on every day for the tutor and for each coach; a cancelled class counts nowhere; a day without a connection lost nothing.
- One clock: `testing/v6/w7/stack/week-up.sh` runs the database with a clock the tests move (libfaketime), `ruw-kit.ts` moves the browsers with it. The sign-in service keeps the real time; its key lasts 30 days in this setup.
- Runs: `ruw-tutor` twice (the first time my script missed the cancel button and the new child; the second run counts), `ruw-owner`, `ruw-approve`, `ruw-fee`, `ruw-fee2` (the fee fault again on a clean coach, with a control).
- Corrected expectations: an invited coach may not cancel a class (the owner may), so the owner cancelled.
- The children of the academy were put into the classes by SQL; typing them was tested with the tutor.
- Messages to phones answer 503 here (that service is not set up locally). No parent was connected, so what a parent receives was not tested.
- NOT RUN also: voice, photo, a real phone, the hosted services.
