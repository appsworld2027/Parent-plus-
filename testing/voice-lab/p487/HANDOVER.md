# P487 to its successor (30 Dec 2026), branch `voice-lab/words`

Goal: the numbers and doubt marks in the Voice lab are true. Brief: points 1 to 6 of P478.

**Done and tested (522 unit tests of hear, doubt, review, results; type check):**
- Point 1: one rule for "the same word", `hear/same.ts`, used by tab b (`score.ts`) and tab d (`doubts.ts`). Pairs in both directions: `tests/voice-lab/hear-same.test.ts`. Answers are remembered per pair of words, else a text of 500 words takes 1.2 s.
- Point 2: `hear/names.ts`. Each time a name is said counts ("1 of 2" when it was lost once). Another spelling ("Meera" for "Mira") is not right. P483's proof: B1 and B2 all right; B3 is P488's.
- Point 4 lies in `review/desk.ts` (`read`, `chosenFirst`): told to P478 for P488.
- Limits: "खुशी" as the name or as the word cannot be told apart in Hindi letters; English words in Hindi letters only as far as `ONLY` and `SHORT_U` go; the page says so.

**Pending:**
- Point 3, cause found, not repaired: `disguise` takes "Meera Kabeer" as one unknown two-word name: a label with `ids: []`, `unknown` and `said` "Meera Kabeer", and `nearNames` skips labels without ids. "Mira Kabeer" too. Repair: such a label of several words is asked again word by word (`who.hide(word)`), each word at its own place. Test in `doubt-marks.test.ts`.
- Point 5, read only:
  - Shruti: nothing loads the worker's program before tab b opens. Idea: `hear/list.ts` builds the engines when the page opens; if the files are kept, call `standBy` there.
  - Hindi engine: each run ends its worker and `standBy` cannot fetch the next one offline, so the second run fails with NOT_HERE and `broke` blames the memory. Idea: in `phone.ts` ask a fresh worker `up` first; if that fails, the program is missing: code OFFLINE without a net, never `broke`, and `status` says that. `had && bad === 'DOWNLOAD'` in `indic.ts` turns into WRONG_FILE, so do not use DOWNLOAD. The worker may not come from a blob: it would lose its own `connect-src 'none'`.
- Point 6: `testing/voice-lab/results.spec.ts:66`, the `//` comment to `/* */`; run that test.
- Figures: those on the page and in `hear-MEASURED.md` were counted by `testing/v6/ai-measure/count.ts` (`hear-indic/measure.mts`), not by `score.ts`; that file has the same fault with short words, but only for other letters. The recordings are not in the repository (`voices.py` makes them, computer voices). Not counted again, not corrected.

Also passed on this content: `page-built.test.ts`; in the browser `hear.spec`, `hear-joined.spec`, `doubt.spec` 64 of 64. The built page files are in the commit.

**NOT RUN:** the other browser tests, the real engines, a phone, Safari, real voices, coach.
