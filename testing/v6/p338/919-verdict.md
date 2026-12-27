# P338: #919, the joined commit (`v6/backlog-1` into `v6/integration`)

Written 27 Dec 2026. Independent reviewer; none of this code is mine. No app code, SQL or builder's test was changed.

| Commit | Verdict |
|---|---|
| `9d3492917` | CHANGES NEEDED: J1 only |
| `aa61c5748` (= `9d3492917` and one line of one test) | **MERGE**, when run **52075722082** is green and P334 has passed the last repair of #913 (`b145938bc`, `5bf4473ab`) |

**Which green counts.** `aa61c5748` stands on two branches. The `ready-to-merge` that was green at 07:47 UTC belongs to run 52075288052 of `v6/bl-rests`. The run of #919, 52075722082, was still going when this was written.

## Findings
| No. | Severity | Where | What | How to see it |
|---|---|---|---|---|
| J1 | must, **repaired** in `aa61c5748` | `testing/v6/student.spec.ts:115` | The test looks for a button that begins with "Messages with"; #918 gave the card a longer name. The app is right, the test is old. | `9d3492917`: 110 of 111 pass, line 113 fails after 30 s. `aa61c5748`: passes |
| J2 | S4, for the backlog, older | `src/v6/week/week.ts:97`, the same line in `week-read/check.ts:16` | An activity after "of" keeps all that follows: "at the house of yoga student Riya", "of Music teacher Riya", "of the dance student Riya" keep "Riya" in the place. The exception for "House of Dance" should end where the name of the building ends. | `parseWeek('Beginners Monday 4 pm at the house of yoga student Riya')`. The parent `ea521a478` did not catch it either |
| J3 | S4, for the backlog, not compared with the parent | `week.ts`, `JOINS` and `HOMES` | "Riya plus Om's home", "Riya and Om ka ghar", "Riya and Om's" (no "home"): place "Riya", and "Om's" can go into the name of a class. "House belonging to Riya", "the house where Riya lives", "House No 5 of Riya" stay whole. | the same way |

Known and accepted by the builder: "House of Little Stars" and "House of Sai" become "Home".

## 1. #918
- **Comparison with V6: not weaker.** Only the expected hidden name of the two cards changes: V6's visible words and V6's own hidden name, both whole, compared letter by letter. The visible words are still compared one by one, and hiding the "Paid" sign from a screen reader does not take it out of the comparison of words. Planted fault: the coach's name taken out of the name of one card, 24 tests fail, `names-seen` and "matches V6" in all four subjects among them; the other 72 pass.
- **15020: no typed name slips through.** A sentence counts as "own" only when the field was never touched. Its words come only from the course: next steps, sentences for home and what a lesson looks for (`src/v6/students/taught.ts`); no screen writes into the last. Names of the academy are still looked for in own sentences. A name typed in any field beside them is asked about as before. If a coach types the app's own sentence word for word elsewhere, it is not asked about there either: harmless.
- **W5:** 37 ways to say whose home, each in four sentences. "The house of Riya" is Home in all; J2 and J3 are what is left.

## 2. The seams
- All five joins were made again: only `TRACE.csv` had a conflict, and nothing was slipped in by hand. No file named by a branch in a row it changed was lost; every file named there exists.
- `copy-seed.json` and the course files, built again from the sources: no difference. Wording version 26 (live round), 27 (#911), 28 (#918).
- `week.ts` and `week-read/check.ts` (#911, #916, #918): the shared rule is the same letter for letter.
- `ParentHomeLeftOpen.test.tsx`: loads the new way in and waits for the part; what it asks is unchanged. 3 of 3 pass.
- **600 KB for a visitor: accepted.** My own export: coach 417 (450), parent 411 (450), visitor 582 (600). 18 KB of room. The growth is said to be the safety rules; I did not measure where it comes from.
- `student.spec`, `fees.spec`, `page-ready.spec`: run together on `9d3492917`, only J1 failed.

## 3. The four SQL files: PASS
Blobs `d711f6474` (4400), `6ba0a98d8` (4410), `f047a08ea` (4430), `6e8007c8b` (4450). PostgreSQL 16, all other files first.
- **All 24 orders**, each file then run a second time: no error, one and the same end. Compared: 1,396 objects (functions with owner and rights, tables, triggers, policies). No object is touched by two of the files. `orders.py`.
- **Doors of 13709** (`p333/doors.py`) with all four in: all right.
- **Old app and new app:** the app calls the same database functions before and after; the refusals are ones the old app can already get.

| Database | Old course files | New course files |
|---|---|---|
| without the four | 27 of 27 can be published | not tried; Publish may reach its time limit (P332) |
| with all four | **16 of 27 cannot be published** until the newest are loaded; the 16 have no named supervisor | 27 of 27 |

So: SQL 4430, then "Load the newest courses" soon after it. For the other three any moment is right.

## NOT RUN
Complete suites (GitHub). The last repair of #913 (P334). `by-cast.py` through a REST server, `letgo` and `places` of P335 again: the SQL file is the same blob. PostgreSQL 17, which is what the hosted database has (17.11): the files check their fingerprints and stop if anything differs. Anything hosted; a real phone, Safari, a screen reader; the Android build by me.

Used: session-handover, verification by running.
