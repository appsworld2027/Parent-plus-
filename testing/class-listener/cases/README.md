# Class listener: the examination

Twelve invented classes with the right answers written beforehand (ORDER.md, "DONE WHEN"). Track 5 writes them; the makers of the summary (track 4) do not change them, and track 5 does not read track 4's work. All names are invented. No sound.

One folder a class:
- `talk.txt` is what is written and read by hand. `words.json` (a `Transcript`) is made from it: `node testing/class-listener/cases/build.mjs`. A test compares the two.
- `class.json` is the `ClassInfo` of `listener/core/types.ts`.
- `answers.json` is written by hand from the text; its shape and what each field means stand in `../score/types.ts`.

`talk.txt`, one utterance a line (a stretch between two pauses):

| Line | Meaning |
|---|---|
| `c watch the shuttle` | sounds like the coach (`voice: coach`) |
| `o me me me` | another voice, `other`: a child, a parent, a helper |
| `u okay` | `unsure` |
| `- good` | not measured, `null` |
| `c hold the ~grib` | `~` before a word: the engine marked it doubtful |
| `+20` | 20 more seconds of silence |
| `gap 45 a call` | 45 seconds that the engine did not hear, and why |
| `@seconds 3600` | first line: how long the class is; the pauses are stretched to fill it |
| `@engine shruti` | the engine whose way of writing this is: `shruti` writes no capitals and no stops |
| `# ...` | a note for people, not in the words |

The number of an utterance (`u1`, `u2` ...) is its place among the utterance lines.

## State, 31 Dec 2026 (P504, handed over)
Done: the twelve texts, `answers.json` of all twelve, the scorer (`../score/`), tests in `tests/class-listener/cases/`.
How the answers were made: the nine short classes and the English hour were read whole. **In the two long classes hi-gayan-hour and mix-cricket-hour only the lines around names, injuries, plans and praise were read (about 60% and 50% of the lines)**, so a moment told without a name may be missing.
Open, in this order:
1. The second look: for each class a fresh agent that sees `node build.mjs --read <class>` and `class.json`, never `answers.json`, writes its own answers (child, part, utterance; important moments; children not heard; what must not be claimed); compare, settle by the text, change `answers.json` by hand. The two long classes above first. Until then the answers are **not checked by anyone else**.
2. `docs/product/class-listener/`: ACCEPTANCE.md, SCENARIOS.csv, PHONE_SCRIPT.md (status "not ready to run"), COST.md. The tests already name CL-J-01 (the set of classes) and CL-J-02 to CL-J-07 (the scorer): keep these IDs for the examination.
3. `check:docs`, `check:scenarios`, `python3 scripts/qa_traceability.py`, the pull request into `feat/class-listener`.

Asked by the orchestrator after contract commit c73dad2dc, for step 2 (acceptance rows and scenarios):
- A recogniser that has INTERNET permission is refused and hears nothing; no cloud backup and no phone-to-phone transfer of recordings; a call pauses Android's words and they catch up.
- A model download only after a tap; ratings and summaries kept apart for each engine and AI; Delete all also removes the coach's voice sample.
- The hour's traffic holds only sign-in, its renewal, the engine list and a tapped model download, unless a summary or a tapped piece is sent.
