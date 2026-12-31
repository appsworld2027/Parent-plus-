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
