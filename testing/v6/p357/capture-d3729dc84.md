# `v6.6/capture` at d3729dc84 against 9c5730e17: MERGE, three LOW

P357, 28 Dec 2026. An unfinished recording belongs to the tab that has it open. This closes my LOW "a second tab is offered a running sound as unfinished".

## Looked at hardest, as asked
1. **A lost page is offered again (15101): yes.** The browser frees the lock when the page goes; seen in the browser, also with a tab closed while it records.
2. **`claim` does not write over what another tab put aside: right.** It holds the lock, reads what is there, and gives the lock back when it is another recording. Dropped ones (`gone`) do not stop it. The coach is told at Finish later that nothing is kept.
3. **Drops go by id: right.** Every way out names its recording; without an id only a tab that no other tab blocks drops.
- Signing out frees the locks. `release` stands behind the last write in the queue, so nothing is written after it. A browser without locks works as before.
- The wait of up to 2 seconds in the "Prepare my review" test is fair: the write is one step longer, and the expectation is the same.

## Findings, all LOW
1. Put aside in tab A, taken up and saved in tab B: A still offers it, from its own memory, until it is loaded again. The same on 9c5730e17. Repair: when B has saved, A should ask the phone's store before it offers what it holds in memory (a photo or video is only in memory, so only for words and sounds).
2. The first write takes a little longer (lock, then a look at the store). A note whose page is hidden and killed 150 ms later was lost in 1 of 3 runs, in 0 of 3 before; from 400 ms on it is kept in both. Repair, if wanted: take the lock when the recording begins.
3. The two new browser tests cannot run with the shared sign-in: the second tab is signed in already and their sign-in step waits for a form. GitHub runs this file per tab only, so it is not red there. `two-tabs.offline.spec.ts` shows how (`both`).

## Ran on d3729dc84
Typecheck clean; 77 unit tests (`v66-record*`), 150 component tests (`V66*`). Browser with the shared sign-in: 48 pass, the 2 of LOW 3 fail (`two-tabs.offline`, `record-ways`, `record-audio`). Browser per tab: 6 pass (`record-ways`: two tabs, lost page, Prepare my review). My own two-tab and hidden-page cases on both commits (temporary, not kept).
It joins with v6.6/console 7035934ba without a conflict.
NOT RUN: Safari, a real phone, the full suites (P352 reports them green).
