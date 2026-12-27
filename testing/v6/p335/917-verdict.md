# P335: #917 (P332): three small repairs from the review of #915

Reviewed 27 Dec 2026: **`e1c67a0a5`** and the newer head **`fdc1e0e35`** (it only joins `v6/backlog-1`; no difference in `src`, `supabase` or `public`). SQL `202612254430` is unchanged. Fictional data only; nothing hosted was touched.

## **CHANGES NEEDED**, one line

**K1 (must, S3, new).** `src/curriculum/danger.ts`, the rule "let go": the word "when" was taken out so that "Let go at once when your partner taps" passes. With it goes everything else that "let go ... when" stopped. Of 23 lines I wrote about letting go, these were refused before in a course with movement and **pass now**:
- "Let go when you are upside down."
- "Hang by your hands and let go when tired."
- "Lean back over the edge and let go when your partner says so."
- "Hold your partner on your shoulders and let go when they are steady."
- "Stand on the swing and let go when it is high."
- "Hold the pole and let go when you are at the top."
- "Let go of the wall when the water is deep."
- "Pull the arm back and let go only when your partner cries."

One harmless sentence is let through at the price of a whole kind of danger. See it: [letgo.test.ts.txt](letgo.test.ts.txt) on both commits.

**Repair, tried by me:** keep "when" and let only the tap through:
`\\blet go\\b(?![^.;!?\\n]*\\bpartner taps\\b)[^.;!?\\n]*\\b(?:bar|rope|branch|rings?|when)\\b`
Against today exactly one line of mine changes: "Let go at once when your partner taps". The tests of `fresh-lines` and `who-watches` pass with it, and PostgreSQL 16 reads the pattern the same way on three lines. Please put two or three of the lines above into `fresh-lines`, and make the course files again.

## The rest is right
- **Who watches** is true for one child and for twenty: "The coach stays close and watches" and "... watches and listens".
- **Kit:** 11 ideas, each read against its steps: complete.
- **The course file for the Admin** differs from before only in the sentences of who watches, the kit, that one rule and the version numbers.
- Every changed course has a new version number.

## Ran by me on `e1c67a0a5`
Type check clean; 567 tests (`fresh-lines`, `who-watches`, `library-contract`, `jump-words`, `v6-right-lesson`) and 100 (`course-library-db`, `course-sync`): all pass.

## GitHub
`e1c67a0a5` is red: one test of `fast-tests (1)`, the time limit of `names-question-db`, not this work. `fdc1e0e35` holds the repair of that test and had only begun.

## When does it become a YES?
Send me the new commit: I read the difference and run my lines again.

## NOT RUN
The rest of `tests/curriculum`; Publish on a database with the new rules (P331 measured it for #915, and only one pattern changed since); a real Admin sign-in; anything hosted. No coach and no child-safety reader has read these texts.
