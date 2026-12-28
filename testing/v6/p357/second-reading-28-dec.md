# P357: second reading, 28 Dec 2026, 04:42 to 05:00 UTC. Only what changed was read again.

| Branch, commit | Verdict | What was seen |
|---|---|---|
| #937 `v6.6/record` 4f7e2787a | **MERGE** | Both MEDIUM repaired. A second tap 40 to 350 ms after the first, mouse and touch, eight gaps each: the sheet stays open and nothing in it is pressed. Photo ring by reading. Bar height and both "on Today" repaired |
| #944 `v6.6/join` 152bf7215, for the lanes read here: record 4f7e2787a, picture c6bd924d9 | **MERGE** on a green `ready-to-merge` (queued) | The Record button with its empty top let through: only the top 6 points are open, everything seen answers to mouse and touch; Enter and Space open the sheet, the yellow keyboard ring stands, focus comes back. `record-bar`, `feedback`, `roadmap` 80 of 80, typecheck, `check:v6`. It does not hold phone-store, capture, check-step or picture-coach |
| #938 `v6.6/picture` ab337dadb | **MERGE** | One tolerance of a test |
| `v6.6/phone-store` 58bb75feb | **MERGE** | A draft for each academy (types and words of the interface only); the menu test knows Recordings. Read, not run |
| #941 `v6.6/picture-coach` f219b983e | **MERGE** | M1 (its half), M2, M3 and all five LOW repaired; 36 component and 37 unit tests of the picture, typecheck. The browser attacks were not repeated |
| `v6.6/capture` e014f70ec | **CHANGES NEEDED** still | A draft without a class stays without one: right. M1 goes away when `v6.6/join` 152bf7215 is merged in. M2 (Play covered at 200 percent text) is open |
| #940 `v6.6/check-step` c06c73966 | **CHANGES NEEDED** still | No new commit |

- The soft light behind Record is left out of the comparison pictures (`testing/v6/pixels.ts`). Not too wide: its place, size and ground are compared in `parts.spec.ts` (`bottombar`, `156,-9 78×54`).
- Still a condition: `share={sharePart}` goes on only together with `v6.6/check-step-2` c6e767b31, and `Line` gets the share that was saved with (P350's half of M1).

**NOT RUN:** the native app (the open top of the Record button there), a real phone, Safari.
