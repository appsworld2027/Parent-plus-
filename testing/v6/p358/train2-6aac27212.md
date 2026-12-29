# Train 2, #945, `v6.6/join-next`, commit 6aac27212: CHANGES NEEDED, one red test

P358, 28 Dec 2026. My part: review and memory, class review sheet, Home, Class to Classes, memory screens, Student and Feedback, founder pack, and P359's joins of the outbox. Nothing HIGH.

## Stops the merge
- `testing/v6/crec.spec.ts:97` fails every time (5 of 5). It looks for "The sound is on the phone you recorded with, or its 30 days are over."; since the join the app says "The sound is not on this phone. It stays only on the phone you recorded with, for up to 30 days…". The newer sentence is true; the test has to follow.

## MEDIUM
- **M1** `src/v6/outbox/Host.tsx:14`: a recording that waited and is sent later is announced as "0 students added". Run on this commit.
- **M2** `src/v6/outbox/outbox.ts:90`: a refused recording whose notice was tapped no longer counts as unsent; signing out deletes its words without asking. Run on this commit.
- **M3** `src/v6/review/ReviewSheet.tsx:36`: Save while "See or edit" holds changed words saves without them and does not say so. The prototype does the same. Sort first, or ask.
- **M4** `src/v6/review/work.ts:153`: "Saved on your other phone" is gone after Finish later and Continue. The save is right.
- Still open from b2ae96919 when this commit was joined: "Not kept" when the phone refuses to delete, and "Not yet" for a course nobody confirmed (P349).

## LOW
- Stop with "Write it myself instead", then Prepare the same words: `review-sort` is asked twice.
- The heading "What we heard. Check it", the heard words standing open, and the two buttons while preparing are not in the prototype. No decision about them was found in `docs/product`; write them down.

**First download, everything joined: coach 443 of 450 KB, parent 437 of 450, visitor 578 of 600.** Seven KB are left.

**Held:** 0 of 154 name leaks; 28 cases of the outbox on the real SQL, no word lost; the real way from Record (sound and written, with and without a waiting draft) into the review and Save, sent once, the phone's store empty after it; a moment stands once in the review, Class history, the child's page, Activity memory and Recordings, on no other child's page; "Kept without a note" names no other child; the browser's own speech never starts while its switch is off; the question and the wipe at sign-out.
**Ran:** typecheck; browser tests: student, feedback, chist, crec, teach, actm, roadmap, classes 407 PASS, 1 FAIL; review sheet, today, plan, class 265 PASS; 20 cases of my own, read one by one. **NOT RUN:** the full run, video, photo and file through Record, a real phone, the hosted database, the real AI, a screen reader.
