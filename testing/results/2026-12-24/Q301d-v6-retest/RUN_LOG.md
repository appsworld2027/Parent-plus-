# Q301d: retest of QA-DEF-14000 to 14017 (session P301, 24 Dec 2026)

**Build:** `0cef22728` (`v6/batch-dec24j`, #884), local, fictional data, nothing hosted. **Expected results:** `EXPECTED.md`, committed before the first run.
**Result:** 20 rows, all PASS: 17 defects fixed, V6-SCR-08, 13 and 18 pass now, so V6-SCR-01 to 27 all pass. 14008 is kept on purpose (05-DECISIONS section 20). 14018 to 14022 are not in this build and not tested.

- Screens 4, 7, 8, 15, 18, 20 and 25 were compared with the prototype again in four subjects; the other 20 screens keep their result of `ee1d6e378` and were not compared again.
- Beside 14017, no fault: a class whose ages nobody said has three lessons before the closing one, so they come round again. In the tutor's week Friday was cancelled and Monday gave "Lines that dance" (taught seven days before) instead of the missed "Colour mixing magic", which came one class later. A cancelled class keeps its place by 05-DECISIONS section 13.
- Runs not counted: `ruw-tutor` once, because another run moved the shared clock (repeated alone); `rur-1` once, because my script looked for "Add students" and the button says "Add Students".
- The end of `ruw-owner` overlapped with `ruw-approve`. The rows of `ruw-owner` up to Saturday are clean and only those are used. 14016 was seen in `ruw-approve` during the overlap: the clock moved by some hours, the cancelled class of Tuesday was ahead all the time.
- NOT RUN: unit, component and full browser suites; a real phone, the live preview, a screen reader. The candidate SQL files are applied only in the local database.
- After the retest the parent moved to `b3b29d0bd`, which changes "Approve and send all" on Today. 14013 was tested again there, on a new build and with new accounts (`ruw-owner`, `rur-3`): the same result, one row for each family. The other rows stand on `0cef22728`.
