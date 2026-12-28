# The four memory screens, `v6.6/history`, commit c525913a5: CHANGES NEEDED

P358, 28 Dec 2026. An early look, before the hand-in; 56dea8d73, pushed since, changes none of the lines named here. App and prototype compared side by side in 38 pairs: all four screens and the three tabs of Class history in drawing at 390, 320 and 430 and in the other subjects at 390; Moments and Activities of those three subjects only as small pictures. For a coach alone with one group: same words, order, colours, spacing.

## MEDIUM
- **M1** `rules.ts` `coveredLine`, `screens/ActivityMemory.tsx:29`: an owner reads "In 3 classes where **you** said the aim was reached" and "What **you've** learned about it" about a staff coach's words. V6-R-88 asks for the coach's own answer. A second wording when the counted answers are not the reader's.
- **M2** `screens/SavedReview.tsx`, `ClassHistory.tsx:64`, `parts.tsx` `ReviewRow`, all `reviews[0]`: a date reviewed by two coaches. "Reviewed by Meera Iyer" stands over Ravi's line, and Ravi's aim "not reached" is nowhere. With an owner's review without an aim the date shows "Aim not recorded", while Curriculum on the same page counts it as covered. Name each coach with their aim; for the mark take the first review that has one.
- **M3** `ClassHistory.tsx:76`: "Needs attention" looks at the classes of this group only; the prototype (`kidSkills` with `HIST()`) at all of the child's. A child in two groups who has gone well in the two newest classes still "Needed practice in 3 classes" here, and reads differently on the child's own page. Judge from all classes, list the children of this one.
- **M4** `parts.tsx` `MomentList`: "Aarav was hit by Kabir and cried" stands as an ordinary card in Moments and Activity memory. 4.4: marked. Show the same mark as Saved class review.
- **M5** `screens/model.ts:33` `namedIn`: after two classes are joined the card "Who your notes mention" is gone, because the old dates carry the old class. Follow `merged_into`.

## LOW
- `SavedReview.tsx`: a review deleted on another phone says "No reviews yet". Better: it is no longer here.
- An owner who opens a staff class with moments only does not read "Not reviewed yet" nor whose they are.
- An activity that is only named in a line for next class shows "0 moments"; the prototype does not list it.
- Without a live class and without a class given, the page is titled Beginners and mixes in dates of another class.
- At 320 long names break inside a word in "Who your notes mention".
- "Originals: Not kept" is fixed text and becomes untrue with "Keep on phone".

**Held:** the counts at 1, 2, 3 and more classes; cancelled class; owner sees no My teaching, no reflections and no Delete of a staff coach; delete without a connection says so and keeps it; offline after reading; server without V6.6; Hindi names, two Miras. No percentage, score, rank or "mastered".
**Ran:** the lane's browser tests 84 PASS, three test files 92 PASS. **NOT RUN:** rights on a real database through the app, a real phone, a screen reader.
