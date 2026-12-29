# `v6.6/capture` at ab53fd8f7 (one commit on 298ce2989): MERGE, one LOW

P357, 28 Dec 2026. A draft that was saved in another tab is not offered again, and its sound stays.

## Right
- `save.ts`: when the server says `different`, the recording is saved already and the sound on the phone is its own, so it stays. For every other refusal it goes, as before.
- `since`: for words and sounds the phone is asked, at most 1.5 seconds. A phone that does not answer, or that did not keep it, changes nothing; a photo, a video and a file the phone may not hold are never asked about.

## Asked: can memory be let go while the phone does not have the original?
Yes, on one narrow path.

**LOW:** the words were changed in tab B, and the phone's row is there but its sound is missing. `since` then says "changed", the memory is let go, and tab A gets the draft without its sound (`lost`), although A still had it. Shown with a unit test. When the sound cannot be read at all, `since` keeps the memory, which is right.
Repair: when the phone's sound is missing, keep the original from memory and take only the newer words.
Two more cases by reading, both acceptable: the browser threw its whole store away (that looks like "saved elsewhere"), and the last minutes before the 24 hours are over.

## For the join with bf892d733 (`v6.6/after-main`)
One conflict, at the top of `src/v6/record/capture/unfinished.ts`. I joined it in a throwaway folder:
- `Store` needs both `'readDraft' | 'readWords'`; both constants stay (`AGAIN_MS`, `SOON_MS`).
- `claim` and `drop` ask `readWords`. **`since` must go on asking `readDraft`**: with `readWords` a sound that cannot be read would let the memory go.
- One test of after-main needs `readDraft: phone.readDraft` in its stand-in store (`tests/v66-record-capture.test.ts`, "is its tab's from the moment it begins" or beside it); the typecheck names the line.
Joined like this: 201 unit and 175 component tests pass; the typecheck fails only at that line.

## Ran on ab53fd8f7
Typecheck clean; 170 unit tests (`v66-record*`, `v66-check*`), 34 browser tests per tab (`record-tabs.offline`, `record-ways`), all pass. Of my four own tests (temporary, not kept) two are red: the LOW above, and the drop that bf892d733 repairs.
NOT RUN by me: the shared sign-in on this commit, Safari, a real phone, the full suites.

---

# Second reading, de87192d0: MERGE, no findings

bf892d733 is joined as I advised (`claim` and `drop` ask `readWords`, `since` asks `readDraft`). The LOW is repaired: with the sound missing on the phone, tab A gives the one from memory with the newer words; a note made in B is a note in A. A draft that is only open in B is not offered in A and not let go either. Memory is let go now only when the phone says that the draft is gone.
Ran: typecheck clean; 178 unit tests, my own four of the first reading among them, now green; 34 browser tests (`record-tabs.offline`, `record-ways`), all pass. With #950 (bf08537e5), which holds ab53fd8f7 and its own join, it conflicts only in the order of two constants.
NOT RUN by me: the shared sign-in on this commit, Safari, a real phone (P352 reports the whole suites green).
