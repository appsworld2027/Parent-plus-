# PR #976, small faults 15030, 15023, 15083 (contains #975)

**DRAFT, NO VERDICT YET: the wider browser run and the browser parts on GitHub have not ended.** Head 9fb460b7f6ac3f1fea89ebe707c690f1ac3b806f. Reviewer P446, 29 Dec 2026, wrote none of it. Whole diff judged against `pilot/development` 1f0d8b5ca; joins it without conflict. Fictional data, robot only.

**The new tests are real.** Run against the old `src` they fail, with the repair they pass: `record-bar.spec.ts` "large words from the start" (390 and 320), `lost-answers.spec.ts` 15083, and 15 cases in `v6-week-sentences.test.ts`. No old test was changed or removed.

| Repair | Result, with my own probe |
|---|---|
| 15030 / V6-R-75 | PASS at 200 percent. 22 text sizes (1 to 3 times, growing and shrinking) at 320, 360, 390, 430: Record is in the middle of every two-line bar; the old app stood up to 168 points off. The bar comes to rest, it never goes to and fro. |
| 15083 | PASS. Stays; read out as an alert; Dismiss reached with Tab and Enter; the same failure twice shows again; goes with the next try and with the screen. |
| 15023 | PASS. 6,600 made-up sentences, old reader against new: no child's name appears where the old one hid it; as fast as before at the 2,000 letters the field takes. |

**Blocking: none.**

**Later list, each proved by a run (S4)**
- **L1. The message covers "Publish my page".** At the end of Your page the coach taps Publish, it fails, and "Your page was not changed. Try again." lies over that very button until it is dismissed (390 and 320 wide; button 579 to 622, message 562 to 647; a tap there reaches the message). Before, it was gone after 2.3 seconds. Dismiss, or the page scrolled to its top, frees it. The new test says "does not cover the button" but does not measure it. `976-message-over-publish.png`, probe E.
- **L2. The message outlives a success.** Publish fails, then a class is taken off in "Correct what parents read", and that works: "Your page was not changed" still stands. The two panels each take away only their own message (`Correct.tsx`, `PageScreen.tsx`). Probe C.
- **L3. A failure that comes after the coach has left** is not tied to its screen: Unpublish, Back, no answer: the words stay on the next screen until dismissed or left. True and useful, but not what the note in `V6Shell.tsx` says; Publish says nothing there. Probe B.
- **L4. A second class is taken for a place.** "Beginners Monday 4 pm at Kothrud and Happy Hands Studio in Baner Tuesday 5 pm": before, two classes; now Beginners on both days, and Monday without a place. The same with a comma before "Tuesday". The guard for a later day is skipped after "in", "near" and a comma (`PLACE_AND`, `week.ts`). The coach sees it on Check your classes.
- **L5. Older, not made here:** just before the bar folds Record is 8 to 14 points off (text 1.2 times at 320, 1.4 at 360, 1.6 at 390, 1.8 at 430); from 2.4 times at 320 the bar is a little wider than the screen. The old app does the same. TRACE says V6-R-75 is Done: true for normal and 200 percent text.

**Tests on this head (robot)**
Running, not reported yet.

**NOT RUN:** the whole browser suite here, a phone's own text setting (large text was made by style in the browser), Safari, Android build, a real screen reader. **Phone-tested: NOT RUN. Coach-tested: NOT RUN.**

Repeat: `pr-976-*.spec.ts.txt` into `testing/v6/` without `.txt`, `OUT=<folder>`.
