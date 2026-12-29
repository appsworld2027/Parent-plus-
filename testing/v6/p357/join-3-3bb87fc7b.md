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

# `v6.6/join-3` c78f575a8, in place of 3bb87fc7b

**Verdict for record, capture, check, share, phone store and tabs: MERGE** on a green `ready-to-merge` of this commit (not begun when this was written).
- It holds #943 502eadc6d, tabs 13848ab89 and capture bf2868949; in the code of these lanes nothing else changed.
- **Capture at the moment a piece is written, my own tests:** the microphone taken away after a piece: the sound is on the check, one draft. The session ended by the server 4.96, 5.01 and 5.03 seconds after the start: microphone off, nothing left on the phone. Two academies: a draft of its own for each, by reading.
- **The ten shares by time** (`playwright.v6.config.ts`): every browser test runs in exactly one of them, `v6-shares.test.ts` passes here; it counts in only for `--shard=N/10`, as the workflow writes it.
- **The Undo test:** only the 6 seconds stand still while the picture is compared; the second Discard runs in real time. Fair.
- Run here: 76 browser tests (record-video, record-ways, check-step, two-tabs and four of my own), all pass; typecheck.
- Not read here: the rules about names and the AI in it (other reviewers).

**NOT RUN:** Safari, a real phone, a real call.

# #945 `v6.6/join-next` b0fc7a2e0, and #943 3f46e7024

| Commit | Verdict |
|---|---|
| #945 b0fc7a2e0, for record, capture, check, share, phone store and tabs | **MERGE** on a green `ready-to-merge`. The app is that of c78f575a8: under `src` one comment differs. The rest is the AI lane's server code (two readers of its own) and records |
| #943 3f46e7024 | **MERGE.** Not in #945 |

**#943:** the picture for a parent is written with `toDataURL` instead of `toBlob`. It is still drawn from the points alone: at most 1080, JPEG only, no place, time or phone name (looked for in the bytes), the size limit as before; the text of the picture lives in one local variable and goes nowhere else. A video without a frame gives no picture instead of a black one. Run here: 25 component tests of the share box, 9 browser tests of picture, photo and JPEG, typecheck.

# `v6.6/review-late` 3db174f23: only the phone's store (`src/v6/record/store`)

**Verdict for that part: MERGE.** `saveDraft` takes the time a draft was begun; it can make its 24 hours shorter and never longer (the oldest of the row, that time and now). One that is over is refused before anything is written. Record's own drafts are kept as before. 72 unit tests of store, capture, sign-out and review drafts, and the typecheck, pass here. The change in `review/drafts.ts` is P358's. No browser test was run for it.
