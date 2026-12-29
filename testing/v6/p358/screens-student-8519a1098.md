# The student's page and Feedback, `v6.6/screens-student`, commit 8519a1098: CHANGES NEEDED, until `v6.6/review` 0cd6456d9 is in it

P358, 28 Dec 2026. Feedback and the student's page were used in the browser at 4b4ca82fd; 8519a1098 (the student's page only) was read, and its browser tests were run. 30 pairs of app and prototype for Feedback: no class yet, two waiting, unfinished, earlier reviews, To parents filled, at 390 in drawing, phonetics, gymnastics, football, and drawing at 320 and 430. After class matches. To parents stood scrolled down in my pictures; its top is compared by the lane's own tests only.

## HIGH
- **H1** This branch still has the older `src/v6/memory/names.ts`. From a review, "Write to a parent" fills in "Aarav: helped नील today.", and it can be approved and sent to Aarav's parent (seen, stand-in server; whether the real one refuses was not tried). Also सैम, Neil in Gujarati and Tamil letters, "Shared with Niel". The same names stand on the student's page.
  **Tried:** with `names.ts`, `rules.ts` and `_shared/review` of 0cd6456d9 laid over this commit, all seven sentences are left out and ordinary lines stay ("Balanced well", "आरव ने balance अच्छा किया"); 70 unit tests of the lane PASS. So joining that commit closes it. A plain merge conflicts in review.en.json, parts.tsx, Notice.tsx, sort.ts, reviewSafetyWords.ts and copy-seed.json.

## MEDIUM
- **M1** `src/v6/students/fromReview.ts` `chooseChild`: words from Aarav's review that the coach has changed ("He cried at first, then tried again.") go along when the chip is changed to Mira S, and can be approved for Mira's parent. V6.5 and the prototype carry typed words along too, but there they did not come from one child's notes. Put changed review words aside for their child, as untouched ones are.
- **M2** `AfterClass.tsx`, `ReviewCard`: two classes called Beginners on one day give two equal cards. V6-GAP-25: told apart by day **and time**.

## LOW
- Earlier reviews do not name the class where a coach has several. An Admin reads "After your next class, talk for a minute", though none is ever offered. "Pictures you shared" comes late and pushes the form down.

**Repaired in 8519a1098, read:** neutral headings over a staff coach's lines; the first three notes of a class as they were said; another way in opens on Overview. **Repaired before:** a classmate who left is "a classmate" for an invited coach, where a line was kept about that child.
**Held:** at most two waiting classes, the coach's own, within seven days, not cancelled, not reviewed; Continue and Discard; a refused review comes back with its lines; untouched review words do not move to another child; words typed for one child survive a visit to another; no safety line; nothing grey goes out; preview is what is sent; offline; server without V6.6.
**Ran:** 112 browser tests of student and feedback PASS at 4b4ca82fd, `student` 76 PASS at 8519a1098. **NOT RUN:** what Class history, My teaching and Recordings show behind their doors in this branch, the name check of the real database, a reload with words in the form, a real phone.
