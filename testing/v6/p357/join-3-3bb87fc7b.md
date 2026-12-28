# P357: `v6.6/join-3` 3bb87fc7b, #943 502eadc6d, `v6.6/tabs` 13848ab89 (28 Dec 2026)

| Commit | Verdict |
|---|---|
| `v6.6/join-3` 3bb87fc7b, to become #945: record, capture bf2868949, check, share, phone store, tabs ec5369651 | **MERGE** on a green `ready-to-merge` of this commit |
| `v6.6/capture` bf2868949 (holds e4c5112ed: 15101, 15102) | **MERGE** |
| #943 502eadc6d | **MERGE.** Not in join-3. One conflict, the generated `copy-seed.json` |
| `v6.6/tabs` 13848ab89 | **MERGE** by reading. Not in join-3: "left" is said again after the phone is emptied, my LOW |

## Capture: a sound under way is on the phone every 5 seconds
My own tests, in Chromium with its pretend microphone:
- The page lost after 12 seconds: one draft, one sound of 10 seconds that can be decoded; opened again it is offered, and Continue shows 0:10.
- Discard 4.95, 5.01 and 5.06 seconds after the start, so around the moment a piece is written: nothing comes back afterwards.
- Six seconds of **video**: nothing of it on the phone.
- Pause, go on, stop: one whole sound of 8 seconds, no second piece beside it.
- Steady typing is kept (the builder's test, run here).

**LOW, by reading:** a second tab of the same coach that opens Record while the first one records is offered that running sound as "an unfinished recording". Discarded there, it is back with the next piece.

## #943
"Not saved yet" turns into Saved when the words have gone, and gives the reason when the server refuses. `check-step.spec` 28 of 28, typecheck.

## Run here on 3bb87fc7b
156 browser tests of phone-store, menu, Home, record-audio and record-ways pass and none failed before my time limit ended that run; then Home, menu and two tabs again to the end, 93 of 93. Typecheck. The class review and the SQL in it are other reviewers'.

## NOT RUN
Safari (it records in another format), a real phone, a real call.
