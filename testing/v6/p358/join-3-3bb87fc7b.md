# Train 2, last commit, `v6.6/join-3` 3bb87fc7b, with `v6.6/review-ui` ab0b7ca87: MERGE

P358, 28 Dec 2026. Only what is new since ac0d49b28 (and, in the review sheet, since 7c6518263).

## The HIGH of 7c6518263 is repaired
Tried in the browser on an exported build, with a phone store that answers after 3 seconds:

| Case | What happened |
|---|---|
| Late, nothing begun | the older review is offered at once and opens with its line |
| Late, "Kabir sang." begun, Finish later, app closed and opened | the new one is offered; after Discard the older one, on the phone all the time |
| The same, new one saved | the older one is offered, on the same page and after the app was closed |
| Older one then saved over the saved review | asked first ("This class was reviewed..."), both lines there, nothing lost |
| Signed out with both on the phone, or while the store is still slow | neither is left |

Both MEDIUM of 7c6518263 are repaired too: Save with changed words saves nothing and says so, and after Sort my words again both children are saved (tried); "Saved on your other phone" after Continue (component test, read).

## LOW, open, none stops the train
1. `src/v6/review/drafts.ts`, `learn` and `keep` (`older ??=`): there is one place aside. Three unfinished reviews begun on three slow starts within 24 hours: the first is dropped (tried on the store in memory).
2. A review put aside gets a new time on the phone's store, so its row can lie there up to 24 hours longer than its own 24 hours. It is not offered any more and is locked to its coach. Repair: drop a row that `learn` finds too old.
3. The older review saved over the newer one of the same phone says "Saved on your other phone". Rare.

## Also read
- 59 changed rows of TRACE.csv: every file they name exists; eight read against code and tests, all true. "Who can be seen: present first" also counts "late" as there, which is sensible.
- `V6CoachRemoved.test.tsx` and `today.spec.ts`: the words and screens are loaded ahead as the app does, nothing is asked less.
- **For P357, not judged by me:** the commit also holds the Record repair e4c5112ed (a sound kept every 5 seconds); I found no review of it.

## Ran at 3bb87fc7b
Typecheck: clean. My probes and the review, outbox and store tests: 297 PASS. Component tests of the review, the check step, the sign-in and the removed coach: 149 PASS. My browser cases: 7 PASS. First download 393 of 450 KB (coach), 387 of 450 (parent), 534 of 600 (visitor).
The lanes' browser tests: 374 PASS, 0 FAIL (class review 111; Today, class record, class history, Feedback, phone store, two tabs, memory access 263).

**NOT RUN:** a real phone, Safari, the hosted database, the real AI, a screen reader; the whole of `npm run check` and the other browser tests at this commit (that is `ready-to-merge`).
