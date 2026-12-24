# Q296 round 2: ten rows of TRACE.csv (session P296, 24 Dec 2026)

**Build:** pull request #831 @ `3532b46b2`. **Expected results:** `testing/v6/w7/smart/expected-trace.ts`, commit 1e3ecf385, before the run. **Data:** fictional; a new local Postgres with every SQL file except 202612050041 (needs pg_net) and 202612231910 (superseded). Nothing hosted.
**Result:** 20 checks: 17 PASS, 3 FAIL. No new defect; three old ones have a rest: 13513, 13432, 13444.

| Row | Result |
|---|---|
| V6-SCR-15, 28, 43, 53, V6-ACT-32, V6-R-37 | Can be set to Done as far as these defects go |
| V6-SCR-07, V6-R-10 | One rest: the line why lessons are general is missing on the page snapshot and on Prepare |
| V6-SCR-16 | One rest: six dance lessons without a water break |
| V6-SCR-20 | One rest: title and line are still V6's sample |

- Correction to round 1: that database also had 202612231910 (an invited coach sends without the owner), which must never be applied. No round 1 row is about sending by an invited coach.
- The project's own tests `access.touch-focus.spec.ts` and `ideas.spec.ts`, red on GitHub for 63cb0e22e, pass here: 70 of 70.
- Jumps without mats stand in 7 lessons of football, dance, yoga, tennis and basketball (quick feet, stopping, animal poses). They are ordinary for those sports and no rule asks for mats; a qualified coach should say so.
- NOT RUN: voice and photo reading, a real phone, coach types at other stages.
