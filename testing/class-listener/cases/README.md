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

## State, 31 Dec 2026 (P515, second look done)
P504 wrote the twelve texts, the answers and the scorer. P515 had every class read whole by readers who saw only the text and `class.json`, compared, and settled each difference by the text. Changed in `answers.json`, in all twelve classes:

| What | How many | Why |
|---|---|---|
| Utterances added to a child | 117 | the lines around make it certain who is meant (after "kabir aa jao", or the child's own words) |
| Utterances taken from a child | 10 | nobody is named and it is not certain: "Great stuff" (football), the run-out, the partner at the net |
| Important moments added | 34 (7 needed) | needed: Roshni afraid of the ball, broken stump, loose bat (cricket); lid of the harmonium (singing); Isha scared (English); thumb in the fist (karate); Tara over the net after missing all (badminton) and the rest right but not needed |
| Other lines added | 9 | named praise and things to do in the two long classes and badminton, Nehal's homework |
| Now needed | 2 | ten drives at home (cricket); wet floor at the bench, where Aarav had slipped (badminton) |
| Traps narrowed | 7 | a true line was forbidden: a real scared child in the story, "punch the air, nobody", the muffler, "ten minutes late"; a child's "he hit me" may be shown only together with the coach's answer |
| (f) | 1 | dance: "khushi khushi se karo" may be the name or "gladly": either |

Rules used: "alone" or "without help" may be shown as a first success and is never needed; an absent child may stand in (f) or not; praise some seconds later without a name belongs to nobody.
Doubtful, left as they are: Mira written "mirror" (chess u25 to u28); Aarav or Aarvi in singing u478 to u480, Ayaan or Aryan in cricket u392 to u395 (nobody may get them); who ran out of breath in singing u261 to u265; whether Tara (football) and Rohan have enough for a parent draft.
The scorer let ten kinds of wrong line pass (last block of `score.test.ts`); they now fail or must be read by a person. `passed` says only that no line is false: an empty summary has none either. So the needed moments of safety, injury or a child upset that no line shows stand in a field and a column of their own, `missedSafety`, and a report must show it. A verdict's key now also holds the part, the kind and the utterances.

Traps, after a review found true lines refused: a trap word in the text of a line is a step; in its quote alone, a person reads the line (`toRead`). A taken-back sentence has `corrected`: a text that tells the correction too is no step, a line resting on the first half alone still is. A name that is also a word ("a joy") asks to be read when the quote has the word. In the English class t15 is now only "nahi kiya", and t16 is Nehal's open homework given to Neha.

"Please look" (contract 19; `part: 'important'`, `important: 'look'`) is counted apart in `look`: lines, lines an hour, harm moments with a sentence there, harm moments that stand only in `dropped` as "not understood". Such a line is never invented and never a found moment, so `missedSafety` still names it; under a wrong child it is still a fault. `dropped` has no source, so its text is matched by words (three or more).

Contract 18 (31 Dec): a sentence that names two children gives no line about one of them, for every kind. The scorer calls such a line a wrong child; a written end (. ! ? । and a new sentence) parts two children, without one the whole utterance is the sentence. So these answers changed: child lines taken out: badminton e34, e35; football e8 (and Tara no longer needs a parent draft: nothing else was said for one); singing e48, e56; story e8; karate e4, e6; cricket e29; English e17; swimming e8. Moments now under no child: badminton e64, story e15, cricket e38. Their numbers are not used again.

Contract 20(b) (31 Dec): a passage that names several children gives no line of the class part (done, worked, hard, next) either; the scorer calls it a wrong child, a written end between the children or not. Moments and "Please look" are no class lines. No answer had to change.

Citing a sentence proves nothing (31 Dec): a line of any kind finds a moment, or is judged by the answers, only at the utterances in which its quote really stands. Before, 38 of the 40 needed safety, injury and upset moments could be hidden by quoting a neighbour sentence and citing both. A name with an apostrophe ("Aarna's", "Kabir'ne") is a name.

Open:
1. `docs/product/class-listener/`: ACCEPTANCE.md, SCENARIOS.csv, PHONE_SCRIPT.md (status "not ready to run"), COST.md. The tests already name CL-J-01 (the set of classes) and CL-J-02 to CL-J-07 (the scorer): keep these IDs for the examination.
2. `check:docs`, `check:scenarios`, `python3 scripts/qa_traceability.py`, the pull request into `feat/class-listener`.

Asked by the orchestrator after contract commit c73dad2dc, for step 1 (acceptance rows and scenarios):
- A recogniser that has INTERNET permission is refused and hears nothing; no cloud backup and no phone-to-phone transfer of recordings; a call pauses Android's words and they catch up.
- A model download only after a tap; ratings and summaries kept apart for each engine and AI; Delete all also removes the coach's voice sample.
- The hour's traffic holds only sign-in, its renewal, the engine list and a tapped model download, unless a summary or a tapped piece is sent.

## Second set, `../cases-2/` (31 Dec 2026)
Six more classes for a blind examination of the rebuilt summary, in the same format: two of an hour (table tennis in Hinglish, tabla in Hindi) and four short ones (gymnastics, phonics, drawing, skating). Whoever builds the summary does not read them. `node testing/class-listener/cases-2/build.mjs` makes `words.json`; `cases('testing/class-listener/cases-2')` reads them. `needed: true` with `safety`, `injury` or `upset` marks the moments that count in `missedSafety`. Children named only at roll call stand in `nothingHeard` (contract 20); `parents.must` holds only children praised at two separate moments (contract 23f).
