# P335: #916 (P333), second look: 15017, 15018, 15019

Reviewed 27 Dec 2026: **`e83ec345a`**, the difference from `afceb0f12`. Fictional names only; nothing hosted was touched. The branch changes no SQL.

## **MERGE, when `ready-to-merge` is green on this commit**

At the time of writing it is **red**: `fast-tests (3)`, one test, see "The red test". It is not this work; the failed job needs to run again.

| P331's finding | Now |
|---|---|
| H1 (must): "Monday 4 pm at Flat 3, Riya home" made a class "3 Riya home" | "My class" at "Home". The class takes its name only from words that say a class ("Beginners", "Yoga for kids") |
| H2: "Happy Home School" became a class "School" at "Home" | "My class" at "Home" |
| H3: "Riya's grandparents' house", "Riya's apartment", "residence" | "Home" |
| 15019: the focus after an answer in the names sheet | It is set when the sheet has gone, not after 400 ms |

**My own lines:** 69 places in 7 sentences, and each place through `week-read` ([places.test.ts.txt](places.test.ts.txt)), old beside new. **No child's name stands anywhere it did not stand before**, and it is gone from many. The app and `week-read` hold the same rule.

## Findings that do not block
| | Sev. | What |
|---|---|---|
| H4 | S4, older, known | A name still stays in: "the house of Riya", "Riya and Om's home" (a class "Om's home" at "Riya"), and, not yet in the row of 15017: "Riya's home with Mira", "Riya's home for Mira", "Riya's home and Mira's home", "Riya apartment", "Riya residence" without an apostrophe. All unchanged by this work. For the backlog |
| H5 | S4 | "at my parents' house" and "at Parents' house" are "Home" now. Right by the ruling "rather leave out than keep" |
| H6 | note | 10,000 letters of only "s' " take 0.42 seconds (before 0.01). Nobody writes that; every other long text stays near 0.1 or below |

## The red test
`V6PreviewNeverCounts.interact.test.tsx`, "the same steps by a parent behind the link...". Alone it passed 10 of 10 on `v6/backlog-1` and 10 of 10 here. With twelve at once on **`v6/backlog-1` without this work**, 1 of 12 failed, at another test of the same file. So the file depends on how fast the computer is. **For P314:** it deserves a repair of its own, otherwise it will stop other pull requests too.

## Ran by me on `e83ec345a`
Type check clean; 614 tests of the week's sentences and `week-read`; 13 of `names-question-db` (the long case is split: the same texts, children and expectations); `SpellingFocus`; in the browser the three tests of the names sheet, the slow one included: all pass.

## NOT RUN
The whole suites here; a real phone, real Safari, a screen reader; `week-read` is not deployed; anything hosted.
