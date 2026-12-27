# Q280 round 8: fourth retest (session P280, 24 Dec 2026)

**Build:** `v6/batch-dec24a` @ `0007dd865`, built in a separate folder, V6 on and V6 off; web, Chromium, 390 and 320 wide. **Data:** fictional; the local database of rounds 6 and 7 with 202612231990. Nothing hosted was touched.
**Lanes:** RTH safety card, leaving children, slow line, refused saves, subject names, the held course's files · RTI accessibility, keyboard, small screens, titles.

Result: 55 checks, 26 PASS, 21 FAIL, 8 NOT RUN. Of 25 old defects 10 are fixed, 11 open or partly fixed (13497 among them: fixed once its SQL file is applied), 4 not retested. 10 new: 1 S2, 5 S3, 4 S4.

- **Safety card (13497):** tested first without and then with SQL 202612232180, applied to the local database at 00:46:50 UTC. The card was opened by pointing another button at it in the browser, because V6 has no door to it.
- 13525 was set from S3 to S2 by the lead tester: one trusting tap brings an old emergency number back.
- The hours after midnight for 13502 were made with artificial time zones on the tester's own academies; New York was a real one.
- Two early runs of an older build tried to sign in at the placeholder address example.supabase.co with a fictional account. The app reported no connection. The probe now blocks every outside address.
- Library tests: 22 of 23; the failing one cannot load the app's screens outside the app (a fault of the test's set-up).
- NOT RUN: a real phone, a real screen reader (the accessibility tree was read instead), Verify your number (switched off in this build), 13446, 13447, 13449, 13450 (not claimed as repaired).
