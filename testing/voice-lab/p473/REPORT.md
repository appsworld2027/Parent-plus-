# P473: independent review of the Voice lab, part two, 30 Dec 2026

No product code was changed, nothing was installed, no AI service was asked. Robot-tested only; phone and coach: NOT RUN.

## Job 1: the repair of the name refusal (a6ed196fd), read on `feat/voice-lab` ae8da272d
**FUNCTION: INSTALL on ae8da272d.** No blocking point is left on the server.

**Changed under `supabase/` since P469 read 6e823de7a:** four files. `prompt.ts` (the repair), `feedback/run.ts` (the reason of a failed run now comes from `counted.ts`), `check.ts` (one reason, PARENTS instead of WRONG_CHILD), `index.ts` (only the comment on verify_jwt). All four diffs were read: right.

**Held** (about 170 invented cases of my own on `mayUsePrompt`): Urdu, Bengali, Tamil and other Indian letters, Chinese, look-alike Cyrillic and Greek letters; accents, wide and mathematical letters; zero-width and other invisible characters; dots, spaces or hyphens between all letters; small, capital and mixed letters; endings in both scripts (Kabirko, Kabirको); MiraShah, MIRAShah, coachKabir, mira_shah; "mirashah" when the list holds "Mira Shah"; many misspellings (Meera, Kabbir, Miira); names inside usual links and e-mail addresses; names that are also words (Asha, Grace, Om). 18 usual sentences and "admiral", "from", "major": no false alarm. 8000 letters built to be slow: at most 0.15 s.
P469's probe on this commit: 0 failed. Feedback, server and live-services tests: 309 passed.

### Still gets through (not blocking)
| # | Where | Case with the list "Mira", "Kabir" | Judgement |
|---|---|---|---|
| 1 | `prompt.ts:39` ADDRESS | Links are not seen: `x.com/coachkabir`, `t.me/coachkabir`, `Example.COM/...`, `example.co.uk/...`, `example.dev/...`. A name standing free in them is still found; only one glued on in small letters is not | CONTRACT section 5 (c) says every link is refused: repair |
| 2 | `prompt.ts:41` JOIN | `Mira2Kabir`, `KABIRcoach`, `कोचKabir`, `मीराKabir`, `Kabirकोच`: no cut at a digit, after capitals, or between two scripts | `मीराKabir` falls under (d): repair with 1 |
| 3 | `prompt.ts:43` | Glued in small letters (`coachkabir`; `mirashah` when the list has only "Mira"), split (`Mi ra`, `Mi*ra*`), digits for letters (`Kab1r`), some misspellings (`Myra`, `Kaber`), letters in circles or small capitals | A limit, not a broken rule: a search inside words would refuse "admiral" for Mira and "from" for Om. The page must state it (CONTRACT says it does; the prompt screen is not built yet) |
| 4 | `contract.ts:40` | A link or an Urdu word is refused with "The prompt holds a name from your list", also when it holds none | The sentence is untrue there; add "or a link, or letters we cannot check" |

Why not blocking: a name written as a word is refused in every script tried, with endings and joined by capitals. What is left has to be typed on purpose by an admin, in a lab for invented names.

### The two points P469 left open
- **`counted.ts:19`, key repeated with JSON escapes: repair before MERGE; the installation need not wait.** ORDER section 3 e says "The key is never shown", without exception, and the probe still reads it (`cf\/token`; also `\u0061bcd`). It needs a service that repeats our whole key AND writes one of its letters as an escape; only the signed-in admin would see it. Repair: also look for the keys in the text with its JSON escapes undone, and if one is there, withhold the raw answer. Test with `\/` and `\u0061`.
- **`handler.ts:58`, WAV with two heads:** still so (120 s was sent to the 30 s engine). Only an admin with a made-up file; Sarvam has no key. Repair: take the length from `lookAtSound(plain)`. Before Sarvam ever gets a key.
- **Who:** P472 (owner of `prompt.ts`), as one small change with 1, 2 and 4, test first; then one new installation.

### NOT RUN
The hosted function, a real sign-in through the gateway, real services, phones, the page. `db.sh` was not repeated: no database file was part of this look.

## Job 2, round one: the whole page on `feat/voice-lab` 3a1de7c24
**CHANGES: two blocking points, both small.** Server code is the one cleared above.

### Blocking
| # | Where | What | Case that fails |
|---|---|---|---|
| B1 | `admin/voice-lab/inputs.ts:31`; `ui.ts` `privacy()` | The page says of my inputs "They stay on this device" and of cloud feedback "Your words leave this phone, names hidden". Not so: the names list and the full words go unhidden to OUR server, which hides them before an AI is asked (`feedback/providers.ts:12`); saving a prompt sends the names too (`feedback/editor.ts` `save`). Nothing is kept there. The design is right, the sentences are not | Seen in Chromium: the call `feedback` carries `inputs.names` and "Mira was brave today…". Say for example: "Kept on this device only. For AI feedback, and when you save a prompt, our server gets them, hides the names before an AI is asked, and keeps nothing" |
| B2 | `inputs.ts:36-40`, `feedback/tab.ts` `start` | While the names field has a fault (31 names; one "name" over 40 letters, so also a forgotten comma) the older list stays in use without a word at Run. Names I typed are then not on the list, and one in small letters goes to the AI. Shruti writes only small letters | Chromium: 31 names typed, box closed: it says "30 names", Run works, the server gets 30, "Zoravar" is missing. `question()` with those 30: "We praised zoravar." is sent as it stands; with Zoravar on the list it is hidden. Repair: no cloud run and no prompt save while the names field has a fault, and say why; test with 31 names and with a forgotten comma |

### Not blocking
1. `hear/tab.ts:14`: "English 20 of 174" was measured with 30 names as keywords; without names it is 30 of 174 (`hear-MEASURED.md`). The noisy results (English 19 of 92, Hindi 14 of 72, mixed 30 of 51) are not named. Say it.
2. `results.ts`, `runs.ts` `csvOf`: "All words and ratings, without the sound", but the lines for each child, next step, "not sure about" and dropped lines are not in the file.
3. `tests/voice-lab/db-lab.test.ts:47` failed once in 8 runs (order of two versions saved one after the other). Probably the same time stamp twice; cause not proven. It can turn CI red.
4. `hear/tab.ts` `store`: when the phone is full, a transcript is only on the screen; there is no "Save again" as in tabs c, d and e.

### Held
- Browser tests 176 of 176; unit 690 of 691 (see 3), that file then 6 of 6.
- Read, right: sound leaves only to our server for a cloud engine, never with names; phone engines work in a worker that reaches no address (its test has a counter-proof); "which child" stays here; the browser's own service says "may leave" before the start; no key on the page; texts are set as text; the page opens only on a clear yes, every door asks again.
- Lost recordings: each piece is written while somebody talks, a cut-off one is offered again, a full phone keeps what was saved, leaving a tab and signing out store first; a late run writes nothing for a deleted recording.

### NOT RUN, NOT READ
Phone, coach, real services, hosted page, Safari. Not read line by line: `needle.ts`, `score.ts`, `doubts.ts`, `corrections.ts`, `letters.ts`, `quality.ts`, `resample.ts`, `result.ts`, `check.ts`; most browser tests were run, their single checks not judged row by row against ACCEPTANCE.md. That belongs to round two.

## Handover
Token line passed (295,410 measured, start 124,682). Next reviewer: round two on the final commit: B1, B2, the server repairs of P474 (job 1 table and `counted.ts`, `handler.ts`), the page repairs of P475, then the part not read above. It is the last round.
