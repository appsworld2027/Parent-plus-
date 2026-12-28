# caa6dc697 on `v6.6/after-main` (head 298ce2989), Record part: MERGE, one MEDIUM to repair next

P357, 28 Dec 2026. QA-DEF-15112 for Record: `src/v6/record/capture/unfinished.ts`, `claim` and `drop`. The review's part (`src/v6/review/drafts.ts`) is P358's.

## Right
- A store that gives no answer is not taken for an empty one: `claim` gives the tab's lock back and nothing is written; the next write asks again. The older recording stays and is offered next time.
- `drop` no longer deletes another recording when the first look fails and the second works.
- A blocked store (a private window) still counts as empty, so nothing waits for it. Without an answer the coach is told at Finish later, as before.

## Finding

**MEDIUM: a recording whose sound cannot be read is no longer deleted.** `claim` and `drop` need only the id, but `readDraft` (`src/v6/record/store/store.ts:74`) reads the sounds as well and throws when they fail.
- `drop` then deletes nothing: a recording the coach saved or discarded stays on the phone until its 24 hours are over. Before this commit it was deleted.
- `claim` then refuses each new recording a place on the phone for as long, while the older one is not offered either.
- Shown with a unit test on the real store, whose rows can be read and whose sounds cannot: before, the drop deletes; now it does not. Rare, but it is about deleting.
- Repair: let both ask for the id alone, a look at the row without its sounds, which throws like `readDraft` when the row cannot be read.

LOW, older: a drop that fails is not tried again in Record, as 298ce2989 now does for the review; after a reload a saved recording can be offered again.

## Ran on 298ce2989
Typecheck clean; 107 unit tests (`v66-record*`, `v66-review-drafts`); 33 browser tests (`record-ways`, `record-tabs.offline`), all pass. My own test is red (temporary, not kept).
NOT RUN: Safari, a real phone, the full suites.

---

# Second reading, bf892d733: MERGE, no findings

Both points are repaired. `claim` and `drop` ask `readWords`, the row without its sounds, so a recording whose sound cannot be read is deleted again and a new one gets its place. A drop the phone did not answer is tried again after 15 seconds, only for that recording and not after signing out.
Ran: typecheck clean; 109 unit tests (`v66-record*`, `v66-review-drafts`) pass. NOT RUN by me: browser tests on this commit.
