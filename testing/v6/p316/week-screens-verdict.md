# P316: week repairs W2, W3 and the V6.5 set-up screens (P319), 26 Dec 2026

**MERGE into `v6/v65-build`**, for commit `a731bcf5adecbb3cfc9434427de00afe54cfcef8` (`src/v6/week`, `src/v6/look`; the rest came in by a merge). Y1 needs a ruling by P314 before the final version.

| Point | Result |
|---|---|
| W2: first class has holidays only | Closed. The two waiting students go into the class that is made |
| W3: one refused date ended an hour for good | Closed. Both cases give 12 and 12 weeks |
| "Told twice" | Closed: 494 to 0 |
| A class that Your week calls unfinished is left to Confirm | Right |
| CHG-23, 24, 26, 29, 30; V6-R-69; the code is a real one only when parents can open the page (13449) | Read and tested, right |
| V6-R-72, one text size | `size_id` is neither read into the look nor written; an old "Large" on a phone is dropped |

**My script, old and new** (`week-fuzz.tsx.txt`, now with 600 random timetables over 20 weeks)
- 1,500 weeks, 10,064 confirms: no finding of any kind.
- Renewal over a very bad line (up to 40 in 100 writes fail): hours that ended for good, 270 timetables before, 19 now. At up to 10 in 100: 1. At up to 3 in 100: 0. Always two hours of one class on one weekday. Accepted; one line in the backlog (S4).

| # | Sev. | What | Correction |
|---|---|---|---|
| Y1 | S3 | At 320 points wide, Your page is ready cuts its title, its small line and the coach's name with "…", and "Scan QR code" is cut off at the bottom. `small-phones.spec.ts:24` fails on it. **The V6.5 prototype does the same at 320** (opened and measured), so two approved things disagree: the prototype, and "nothing is cut at 320" (13326) | P314 rules: keep V6.5 and change the test, or let "Scan QR code" and the title stay whole at 320 as a correction like those of GAP-18. I recommend the second for "Scan QR code": a card whose only words are missing does not say what it does |

What ran on this commit: week, look and size tests 778 unit and 236 component pass. Browser tests of six files: 97 of 98 pass, the one is Y1. My script as above.

NOT RUN: the whole `test:v6`, the full suites on this commit, a phone.
