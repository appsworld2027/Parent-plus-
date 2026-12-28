# `v6.6/check-step-2` at fc9855013 (one commit after fd605694c): CHANGES NEEDED

Read by P357, 28 Dec 2026. Only the four files that changed. fd605694c before it stays MERGE.

## Findings

**HIGH: Record, and every other V6 part, now waits for a font V6 does not use.** `src/start/parts.ts:11` with `:13`, used in `src/v6/shell/registry.ts:17-21`.
- Before, the font of the app before V6 failed at once, so no part waited for it. Now it loads, and `withLetters` holds the part back until the font is there, or for `LETTERS_MS` = 10 seconds. Nearly all V6 parts are wrapped: classes, students, week, record, review, picture and more. The file is `BricolageGrotesque.ttf`, 408,496 bytes; V6 is set in Plus Jakarta Sans.
- Measured in Chromium, from tapping Record on Today to seeing "Record audio" (one run each):

| The font | fd605694c | fc9855013 |
|---|---|---|
| never answers | 163 ms | **10,481 ms** |
| is missing (404) | 123 ms | 178 ms |
| normal, local server | 125 ms | 135 ms |

- To see it: hold every request whose address has `Bricolage` in it (`page.route`, no answer), open Today, tap Record at once. On a slow phone line the wait is the time the font still needs, up to 10 seconds. A coach who wants to record a moment loses it.
- The tests that passed all ran where the font comes at once, so they could not show this.
- **Smallest repair:** a V6 part starts the font but does not wait for it; only `EARLIER` (`src/start/parts.ts:28`), which really is set in it, waits. Add a test: the font never answers, and Record still opens.

## Right in this commit
- `src/parent/SharedPicture.tsx`: the letters are asked for after the picture is there or has failed. This closes my LOW finding. The check for a withdrawn picture is untouched.
- The list form that expo-font wants is right for `EARLIER`.

## Ran
Typecheck clean. `first-letters` and `ParentSharedPicture`: 13 component tests pass. `parent-shared-picture.spec.ts`: 5 browser tests pass. My own timing test: 3 cases on each commit (temporary, not kept).

NOT RUN: a real slow phone line, Safari, a real phone, the full suites.

---

# Second reading, 6844e7a60: MERGE

The HIGH is gone. `src/start` equals fd605694c, so no V6 part waits for the old font. Against the head of #946 (0980bdac9) only four files differ: `SharedPicture.tsx` as I passed it, two test files and one backlog row, which states the old font fault correctly.
The new browser test holds the font back for ever and opens Record, Classes, Students, Feedback, Menu and Recordings. I put fc9855013's `parts.ts` back for one run: the test fails. On 6844e7a60 it passes.
Ran on 6844e7a60: typecheck clean, 12 component tests, 34 browser tests (`check-step`, `parent-shared-picture`), all pass.
NOT RUN: a real slow phone line, Safari, a real phone, the full suites.
Known and left (P314): inside the coach's app the older pieces stand in the phone's own letters.
