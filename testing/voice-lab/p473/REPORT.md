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

## Job 2: hand-ins and the whole
Not begun; waits for P470.
