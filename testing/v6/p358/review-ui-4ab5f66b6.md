# Class review sheet, `v6.6/review-ui`, commit 4ab5f66b6: MERGE, two MEDIUM to repair

P358, 28 Dec 2026. Used in the browser on an exported build with a stand-in server; only what was open at 28657e1c1.

**Gone:** H1 (1:30 recorded, Add more refused, then allowed: it goes on from 1:30, both sounds are there); H2 (a line taken out after a refusal is not saved); H3 (words and sounds handed over while a draft waits are there after Continue and after Start again, nothing sent before the tap).

## MEDIUM, before V6.6 is done
- **M1** Two phones: the coach is told and keeps every word, but the newer review is not shown (4.7).
- **M2** `CheckLines.tsx`, `work.ts`: X while "Sort my words again" runs, or with "See or edit" open, brings back the old words. The text of that box belongs in the draft.

## LOW
- `src/v6/review/sort.ts`, lane E: "Diya painted a whole village" asks "Who is it?" though there is one Diya; "Diya drew a village" does not. One needless question, nothing wrong is saved.
- Still open from before: "Say.. Reached?" in phonetics, "Write down my words as I talk" not offered, no cursor in the write box. Not looked at again.

**Ran at 4ab5f66b6:** the lane's browser tests of the sheet, 109 PASS on that export. My 23 cases: 20 ran through; three stopped before their end, each because the app did what it should or asked the question under LOW: the child of the other class is not offered any more, and twice Save waited for "Who is it?". So saving after handed-over words was **NOT RUN**. First download 437 of 450 KB (coach), 431 of 450 (parent), 572 of 600 (visitor).
**NOT RUN:** the way from Record itself, a reload while recording, the pairs by eye at this commit (last at 977029085), a real phone, the real server and AI, a screen reader. The branch does not hold `v6.6/review` 0cd6456d9 yet: join both.
