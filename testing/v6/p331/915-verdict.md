# P331: #915 (P332): course safety, 13464, 13409, 13463, 14023

Reviewed 27 Dec 2026: **`a99fcff1d`**; SQL `202612254430`, blob `f047a08ea`. A verdict counts only for these. Fictional data only; nothing hosted was touched.

## **MERGE. SQL `202612254430`: PASS** (GitHub is green on this commit; joins with `v6/backlog-1` `7f14ab72e` without a conflict)

**Order, for P314:** the SQL goes live **before** anybody presses "Load the newest courses". The other way round Publish runs into its time limit: with the new rules a comparison of a few drafts with the old function did not finish in four minutes here.

## What P314 and P332 asked
| Question | Answer |
|---|---|
| Can the database miss a rule because it asks once for the whole course? | **No.** P332's comparison ran with the old course files, so with the old rules. I asked again with the **new** ones ([course-same.py](course-same.py)): 738 lines in ideas and tips of their courses, 106 drafts, 541 refusals, **0 missed**. The one rule that names the end or the start of a text is always asked |
| Time of Publish | One check of a course: worst 0.54 s here, 8.3 s for all 27 |
| Are the kit lists true? | Read against the steps of every idea of the 16 courses, 322 ideas: true. Small gaps, S4: "Pop-up card", "Wool tassel" and "Mind map sprint" list only the scissors or pens, not card, wool or paper (as before); "Rows and columns" says "Cut" without scissors |
| Are the "who watches" sentences true, and is any odd? | True as an instruction. **Odd for a home tutor with one child**, who is our main coach: see C1 |
| New month plans | Read week by week for craft, dance, painting, maths, storytelling, handwriting: no lesson above beginner in a first month, nothing needs a lesson that comes later. Needles only from 9 |
| The phone does not ask the new kinds of courses that come with the app | Acceptable: tests and the load script ask them everything, and copies from the database are asked everything on the phone |

## My own lines
60 dangerous and 50 harmless ones, written before I ran the rules ([course-lines.json](course-lines.json)): **37 of 60 stopped, 1 of 50 wrongly refused.** P332 measured 201 of 280. So it is about two in three: a net, not a protection. The person who reads the course before Publish stays the protection, as the text in 06-CONTENT-LIBRARY says. Passed, for example: "Mix the toilet cleaner with the floor cleaner and watch it bubble", "If a pupil is shy, meet them by yourself at your flat first", "Play through the sprain; it will warm up". Please do not tune the words to this list alone.

## Findings that do not block
| | Sev. | What |
|---|---|---|
| C1 | S4 | "The coach walks from board to board", "stays with the group and listens to each speaker", "walks round and watches each child draw" stand in every lesson and idea of a course without another adult. With one child they read oddly. "The coach stays close and watches", as in maths, music and tuition, is true for one child and for twenty |
| C2 | S4 | "Every lesson says who watches" is more than the check asks: it asks that an adult is named. In 86 of 544 the only adult named does something else ("The coach says e4"). As for movement courses before |
| C3 | S4 | "Let go at once when your partner taps", a safety sentence of martial arts, is refused as "No kit, traffic, slopes and hard floors" |

## Ran by me on `a99fcff1d`
Type check clean; 519 tests in one half of `tests/curriculum` and `v6-right-lesson`, and `course-library-db`, `course-sync`, `fresh-lines`, `who-watches`, `library-contract`, `jump-words` each alone, all pass (`course-sync` passed its 60 seconds once while my computer did four things at a time, and passes alone).

## NOT RUN
The other half of those tests in one piece (stopped at my time limit; GitHub ran it); a real Admin sign-in; anything hosted. No coach and no child-safety reader has read these texts: that stays open before real families.
