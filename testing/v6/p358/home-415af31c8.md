# Home, `v6.6/screens-home`, commit 415af31c8: MERGE, with one part still open

P358, 28 Dec 2026. This verdict is about Home. The branch also holds #936 at 745cd4b8e (`screens-745cd4b8e.md`): its M1 has to be repaired as well.

**Compared app and prototype in the browser**, at e9a305a4e: new coach, next class, in class, class over, reviewed, in drawing, phonetics, gymnastics and football, at 390, 320 and 430, and "unfinished" in drawing: 63 pairs. At 390 and 430 no difference in words, order, size or colour. At 320 the app is tidier on purpose. No sideways scroll; the Record button covers nothing that cannot be scrolled away. At 415af31c8 the pairs were not looked at again by eye; its own comparison tests ran.

**Repaired since e9a305a4e, read:** a started class stayed "in progress" four hours after its end and hid the review; a tick was gone after a reload (read from its own table now); a tick sent later said "0 students added".

## Open
- **MEDIUM, before V6.6 is done:** "Unfinished review" with Continue and Discard (CHG-44) is not on Home. TRACE.csv says so. `DraftCard` and, on `v6.6/review-ui`, `useDraftReview` are ready.
- **LOW** `src/v6/today/teach.ts` `peek`: a plan with no stages at all would stop the screen. No way to get there was found: the coach's own words are always kept with the suggested steps.
- **LOW** Between two weeks the class says "Theme: Shapes with faces" (week 2) while the card below says "Week 1 of 4 is ready".

**Held:** three quick taps, tick without a connection, "Last time", a safety line is not shown there, cancelled class, one class over and one to come, invited coach, Admin, owner of a staff coach's class, server without V6.6. No score, percentage or invented skill. First download 428 of 450 KB (coach), 422 of 450 (parent), 563 of 600 (visitor), at e9a305a4e.

**Ran at 415af31c8:** typecheck; `today`, `today-faults`, `academy-today` in the browser 112 PASS; five unit test files 175 PASS. **NOT RUN:** a real phone, a screen reader, the hosted database, Home after a review saved for real.
