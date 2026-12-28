# The student's page, `v6.6/screens-student`, commit 32c423b12: CHANGES NEEDED

P358, 28 Dec 2026. An early look, before the hand-in. 30 pairs of app and prototype side by side: three tabs, filled and empty, at 390 in drawing, phonetics, gymnastics, football; drawing filled at 320 and 430. The look holds.

## HIGH
- **H1** (partly repaired in 547b461bf, read) An invited coach's list holds only children who are in the class now, so a classmate who left or is in another class was shown by name: "Joined in with Zoya", "Zoya's relay", "Give Aarav and Zoya more time". `everyoneIn` now adds every child a line was kept about. Left: a child this coach never kept a line about. The words have to be cleaned where the whole list is known, on the server, or an unknown person has to become "a classmate" for whoever is not the owner.
- **H2** `src/v6/memory/names.ts` (lane E; still there on 0d004db66, run by me): names in Hindi letters stand on another child's page, for the owner too: "Helped नील today", "मायरा ने रेहान को मारा" on Rehan's page, with Neil and Myra on the list. 14 of 54 names tried came through, as long as nobody saved their Hindi spelling. The reader marks them as an unknown person and `classmates` puts them back. **`toParent` lets both sentences through to Rehan's parent.** Repair: an unknown person in an Indian script is "a classmate", and `toParent` drops the line.

## MEDIUM
- **M1** `ChildMemory.tsx`, `parts.tsx` `ThenNowCard`: the owner reads "What you noticed last", "From notes you kept", "You kept for next class" over a staff coach's lines. A neutral heading when a line is not the reader's.
- **M2** `rules.ts` `nextFor`: "Next time I will start with a shorter explanation" stands on Will's page; "Give Dev S more time" is missed for "Dev S.". Capitals count for a name that is a word; a full stop at the end does not.

## LOW
- Children called Star or Hope: "Was a a classmate today". A class called "Aarav and Diya" stands under Aarav's name. More than three notes in one class: the last three, the prototype takes the first three. Moments, then a moment, then Students and the same child opens on Moments. At 320 "Needed practice" runs to the arrow.

**Held:** the dots count this child's classes only; every sentence at 2 and 3 classes, up after work, mixed; a safety line stays out of Then and now; Meera and Mira, Arav and Aarav, small letters; the old "3 of 5 skills growing" is gone; Admin and invited coach get no conversation; offline after reading; server without V6.6.
**Ran:** student, more-student, student-doors, feedback in the browser 122 PASS. **NOT RUN:** the class and child handed to Record (its buttons were off in this branch), Feedback of CHG-50 (not built yet), a removed coach, a child in two classes, a real phone.
