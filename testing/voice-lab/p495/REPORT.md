# P495, independent last look at the Voice lab page (30 Dec 2026): MERGE

Looked at `99643b14e..5abcc0d0a`, `admin/voice-lab` and its tests (P493). No blocking point.

1. **Names right.** P491's `proof.mts` reads 0, 0, 0, 0, 1, 1 of 1.
   - `names.mts`: 30 invented names in both alphabets, every ordered pair, both list orders. Another listed child counted as right: 0 of 31,744. A right name turned wrong because of the other child: 0 of 31,744. With an ending (ne, ko, ki): 0 of 23,312.
   - `more.mts`: whole names, two children in one sentence, an ending on the longer name: 26 of 26 as expected.
2. **Store.change**, `race.spec.ts` in Chromium with the real browser database: 16 of 16.
   - New text typed twice, 0 to 12 ms after "Save again": the newest counts, whether the whole transcript or only the text was missing.
   - A recording deleted just before or just after "Save again" stays deleted, also after a second "Save again" and later typing.
   - Truth and a correction together: read, and covered by P493's four browser tests (not repeated).
3. **The two sentences are true.** The figures were written by 14:20 on 30 Dec, the counting was repaired at 14:54 (`ebf6060d8`). A listed "Mira" is not found in "Mirajump" or "xMira".
4. The built files in `public/admin/voice` are the same as a fresh build of this source.

**Short list, not blocking**
- When the whole transcript was missing, text typed in the first few milliseconds of "Save again" is not saved by that press: the page keeps saying "Not saved on this phone yet", and the next press saves the newest text. Nothing is lost while the page is open, and it warns of closing.
- The sentence about names is a little stricter than the page: "Mirane" and "SuperMira" are found.

**Tests run on `5abcc0d0a`:** the three scripts and the spec above; unit `hear-score`, `review-desk`, `review-lines`: 92 of 92.
**NOT RUN:** the whole browser and unit suites (passed before, not repeated), Safari, a phone, real engines, real voices, a coach.
