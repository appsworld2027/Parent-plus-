# Train 2: class review sheet c3a6c78aa and memory screens b2ae96919, P358, 28 Dec 2026

## Class review sheet, `v6.6/review-ui` c3a6c78aa: MERGE, the two MEDIUM of 4ab5f66b6 still open
In the review itself only two lines of `sort.ts` changed since then.
- **MEDIUM** Two phones: the newer review's lines are not shown (4.7).
- **MEDIUM** X while "Sort my words again" runs, or with "See or edit" open, brings back the old words.
- **LOW, new** X while preparing, then Prepare at once: the same sound or words are asked for twice. It costs AI use, nothing is saved twice.
- **LOW** no "Write down my words as I talk", no cursor in the write box, "Say.. Reached?".

**Held, tried here for the first time:** saving after words and sounds were handed over; a refused review, a line taken out and a moment that joins meanwhile; a review deleted on another phone; leaving in the middle of preparing by X, Back and reload: nothing lost, nothing saved twice.
**Ran:** the sheet's browser tests 109 PASS; 23 cases of my own, read one by one; 26 pairs of app and prototype by eye at 390, no new difference; first download 437 of 450 KB (coach). **NOT RUN:** the way from Record itself, a real phone, the real server and AI, a screen reader.

## Memory screens, `v6.6/history` b2ae96919: MERGE, two MEDIUM to repair
Only what came after f88a046af: Originals, the card Recordings in My teaching, Curriculum covered.
- **MEDIUM** `src/v6/record/recordings/screens.tsx:38`: when the phone's store refuses to delete, "Delete originals now" says that it did not work and then the page says "Not kept", while the sound is still on the phone and can no longer be played or deleted there. Take the sound from the phone first, then the row on the server.
- **MEDIUM** `ClassHistory.tsx`, `taught`: with a course nobody has confirmed, every week says "Not yet", also after four classes whose aim was reached. The coach's own answer is what counts (V6-R-88). Hide the card, or say that the course is not confirmed.
- **LOW** a store that cannot be read says the sound is on another phone; with two sounds and one of them elsewhere nothing is said of the other; My teaching says "Your reflections start here" while the list of recordings loads or has failed.

**Held:** Originals tells the truth for nothing kept, kept here, kept on another phone, after 31 days, and while a review waits; Delete takes only this review's sound; an owner never sees a staff coach's sound, also on the same phone; no download, share, full screen or picture in picture; the card shows only recordings meant for My teaching.
**Ran:** 126 browser tests PASS (chist 30, crec 30, actm 16, teach 18, phone-store 16, record-audio 16); 129 unit and component tests PASS. **NOT RUN:** Admin on these two parts, two real sign-ins on one phone, a real database, a real phone.
