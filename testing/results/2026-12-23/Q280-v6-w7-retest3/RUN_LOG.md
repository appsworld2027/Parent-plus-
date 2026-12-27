# Q280 round 7: third retest (session P280, night of 23 to 24 Dec 2026)

**Build:** `v6/batch-dec23c` @ `804c7b4f6` (#809), built in a separate folder, V6 on and V6 off; web, 390 x 812, Chromium. **Data:** fictional; the local database of round 6 with the five new SQL files and all 40 course files. Nothing hosted was touched.
**Lanes:** RTE the 27 courses in the app, swimming's hold, the kit question · RTF names, families, guests, V6 off · RTG offline reading, dates, repaired details, one whole first journey.

Result: 112 checks, 54 PASS, 53 FAIL, 5 NOT RUN. Of 71 old defects 32 are fixed and 39 open or partly fixed; many of those were not claimed as repaired in this commit. 14 new: 2 S1, 2 S2, 10 S3.

- Both S1 (a guest reads a child's name in a class name with a Hindi or Marathi ending or a missing hyphen; a child who left can be named to families) were repeated by the lead tester in the database.
- Two findings of lane RTF were set from S1 to S3 by the lead tester: "MiraKabir" in one word is a known limit of the rule, and a message sent before a child joined could not have been stopped when it was sent.
- Library tests on this commit: 21 of 22. The one that failed is a fault of the test's set-up (it loads the screens outside the app). Swimming's rows in that log show the general course, because it is held.
- **Mistake in lane RTE:** 17 pictures of the other lanes were saved again with fewer colours; the words in them can still be read.
- The lead tester stopped the local services a moment too early; Ideas without a connection was therefore not run.
- Seen once and not again: Today said "We couldn't load this" just after the connection came back.
- NOT RUN: a real phone, opening coaches' photos (no storage here; the rule was read), the hosted database, and the kit question on a screen (no screen asks it yet).
