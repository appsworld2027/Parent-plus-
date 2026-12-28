# #935 `v6.6/review`, commit 0d004db66: CHANGES NEEDED (first MERGE, taken back)

**Taken back, 28 Dec 2026, 03:45 UTC.** Reviewing the student's page showed one more HIGH in this lane's `src/v6/memory/names.ts`, which I had missed: a classmate's name in Hindi letters stays when nobody saved that spelling, and `toParent` offers it to another child's parent. Run on this commit: "Helped नील today" and "मायरा ने रेहान को मारा" both reach Rehan's parent, with Neil and Myra on the list. See `screens-student-32c423b12.md`, H2. Everything below stands.

P358, 28 Dec 2026. Only what changed since ca668b7a5 was read again. My own probes were run again on this commit: 17 sentences and the outbox (28 cases on the real SQL in a disposable database). The probe of the outbox was corrected first: its stand-in for the server did not give back the fields the repair reads.

**Gone:** H1, H2, H3, H5, H6 (one child named once each), H7, H8; M1 to M12. In no case of the outbox is a word lost now: refused saves stay on the phone, joined with what comes after.
**With lane C (P343):** H4, "bit", "scratched", "were fighting" still have no safety mark; the words belong in the shared list. Open until then.
Dictation without a full stop (2,600 letters) becomes six lines of at most 479 letters, all on the right child.

## Left, none stops the merge
- **MEDIUM** `src/v6/review/sort.ts`: two Miras in one sentence ("Mira was brave and Mira was shy") is still one line with one question; the answer gives one child both halves.
- **MEDIUM, for the sheet (P356):** `keepReview` now joins refused words. The sheet shows those words to the coach first, so it has to pass `took: true`; without it a refused line that the coach took out comes back.
- **LOW** After a lost answer and then a refusal for another reason, or a moment saved in between, the coach still reads that another phone was first. The words stay.
- **LOW** `service.ts` `withWaiting`: while "add more" waits without an answer about the aim, the class shows "Aim not recorded".
- **LOW** The same review saved twice without a connection counts its seconds twice.

**Ran:** typecheck, check:v6, check:library: 0 problems; four test files of the lane 163 PASS. **NOT RUN:** the hosted database, a real phone, two real connections at once; the cards of `parts.tsx` are looked at with the screens that draw them.
