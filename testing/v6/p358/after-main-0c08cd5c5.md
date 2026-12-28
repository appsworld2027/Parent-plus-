# `v6.6/after-main` 0c08cd5c5 (P356, QA-DEF-15112): MERGE, with one older MEDIUM

P358, 28 Dec 2026. One commit on 2f93a8925 (#949, merged). `readDraft` throws when the phone's store could not be read; `drafts.ts` writes and deletes nothing until it has answered once.

**Tried to break it:** 3,000 random runs (`probes/silent.probe.txt`): an older unfinished review on the phone, a coach who writes, saves and starts again, a store that goes silent and comes back at any moment. Each run ends with the store answering for two minutes.

| 1,500 runs each | a review that should be on the phone is not | a finished one is still there |
|---|---|---|
| one tab, before | 998 | 68 |
| **one tab, now** | **96, never the older one** | 73 |
| one tab, with the retry below | 0 | 0 |
| two tabs, before | 729 | 60 |
| two tabs, now | 196 | 73 |

- **The defect is repaired.** With one tab the older review is never lost any more.
- **The second try while the coach writes:** right. What the coach has on the screen stays in front, the older one waits behind it.
- **MEDIUM, older, not made by this commit: a failed write is never tried again once the store has been read.** Reproduce: the store answers, write a review, the store goes silent, save the review, the store comes back, reload: the finished review can be offered again as unfinished. The same way a new review stays only in memory until the next change. In `write`, on an error: remember that the phone is behind and call `again(b)`; in `again`, also go on when it is behind. Tried here, not pushed: one tab 0 and 0, the 24 tests of the drafts green, typecheck clean.
- **LOW: every change waits its own 8 seconds in the line.** Forty changes while the store stays silent: the last is answered after 316 seconds (20 before). Finish later and Discard wait 2 seconds at most, and the first answer already says "not kept", so the coach waits for nothing. Better: a change that has a newer one behind it does not ask the store.
- **LOW, older: two tabs that both write** share one place on the phone, and the later one writes over the other. In 28 of 1,500 runs that cost the older review.

**Ran on 0c08cd5c5:** typecheck clean; unit 364 of 364 (v66-review, v66-record, v66-phone); component 116 of 116 (V66Review, V66Record); browser 65 of 65 (class-review-flow, class-review-saved, phone-store). **NOT RUN:** the full suites (P356 ran unit and component), Safari, where this happens most, and a real phone.
