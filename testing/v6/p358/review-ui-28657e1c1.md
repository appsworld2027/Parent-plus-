# Class review sheet, `v6.6/review-ui`: CHANGES NEEDED

P358, 28 Dec 2026. Used in the browser at 977029085 (exported build, stand-in server). The newest commit, 28657e1c1, was read: H1, H2, H3 and M2 stand there unchanged.

## HIGH
- **H1** `Talk.tsx:23`: 1:30 recorded, Add more refused, "Try the microphone again" allowed: the 1:30 is deleted. `w.record(d)` has to go on with "add more" when it was asked for.
- **H2** `work.ts` `save`, the `changed` branch: a first save waits, the sheet is opened again, more is saved, and the refusal arrives while the sheet is open. The coach takes Aarav's line out, reads "Save 1 note", and three lines are saved, Aarav's among them. After a refusal show the lines the outbox still has, and set `took: true`.
- **H3** `work.ts:44-50`: opened with `start: 'prepare'` while an older draft waits, Continue and Start again both drop the words and sounds handed over. It bites as soon as Record mounts that step.

## MEDIUM
- **M1** Two phones: the coach is told, the newer review is not shown (4.7).
- **M2** `work.ts:102, 135`: X while "Sort my words again" runs, or with "See or edit" open, brings back the old words.
- **M3** Feedback has no card for the unfinished review, though the sheet says "finish it later from Feedback" (P355's screen).

## LOW
"Say.. Reached?" in phonetics; "Write down my words as I talk" is not offered; the write box does not take the cursor.

**Gone:** typed text lost on another line, X, Finish later, reload; Saved counts moments; nearly all the looks; Home goes on with a draft and its sound, Discard empties the phone's store.
**Ran at 977029085:** first download 437 of 450 KB (coach), 431 of 450 (parent), 572 of 600 (visitor), its 18 unit tests PASS. The lane's own browser tests: 100 PASS, 10 FAIL; most of them looked for a Home without the new card, and the lane has changed those tests since. **NOT RUN:** those tests at 28657e1c1, a real phone, the real server, a screen reader.
