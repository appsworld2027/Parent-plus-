# P483: Voice lab, the page code read line by line, round two (30 Dec 2026)

Read: `feat/voice-lab` d4045d139, the files of the brief in `admin/voice-lab` and `supabase/functions/_shared/voice-lab/check.ts`. No product file changed. **Verdict: CHANGES, three blocking points.** No blocking point in the new engine.
Run again: `node --experimental-transform-types --no-warnings testing/voice-lab/p483/proof.mts` (8 lines WRONG today; ends with 0 when repaired).

## Blocking
| # | Where | What | Case that fails |
|---|---|---|---|
| B1 | `hear/score.ts:7` (`a.length > 2 && b.length > 2`); `doubt/doubts.ts:90` | False number. Tab b says "The same sound in another spelling or other letters counts as right", but words of one or two signs are never compared by sound: को, ने, है, तो, आज. Tab d compares the same typed text letter by letter, so there every word in other letters is wrong | Typed "aaj sab ne accha kiya hai", heard "आज सब ने अच्छा किया है": **5 of 6 wrong**, should be 0. Tab d, "mira ne jump kiya" against "मीरा ने जंप किया": 4 wrong words not marked. IndicConformer writes only Hindi letters, so this decides the comparison |
| B2 | `hear/score.ts:28-30` (`found`, `said`) | False number. "Right" asks whether the app is SURE who is meant, not whether the name was heard right; a listed name that only resembles the spoken one counts as said | "Mira danced" / "mira danced": **Names right: 0 of 1**. Shruti writes no capitals, so its names are marked down. Also 0 of 1: "मीरा नाची" heard exactly, "May danced well" heard exactly. List Arav and Aarav, only Arav said and heard: 1 of 2 |
| B3 | `review/corrections.ts:32` (`line: out[Math.min(i, count - 1)].line`), reached by "Take" and "Use this" in tab d (`doubt/tab.ts`, `settle`) | Wrong child. An entry can run over the end of a line; the new words are given to lines by counting, so one child's words land in the line given to another, without a word | Line 1 "mira danced really very well" (given to Mira), line 2 "cover fell down". The other engine heard "kabir": Take makes line 1 **"mira danced kabir"**. Repair, for example: an entry ends where a line ends |

## Not blocking, in this order
1. `corrections.ts:32`: a word that a taken wording leaves as it was stays doubtful with its old other wording; taking that too doubles words. "ko good ne" against "ne gir ne": Take, then Take again, gives "ne gir ne gir ne". Only with repeated words, visible, Undo works.
2. `hear/tab.ts:117` and `:36`, `review/desk.ts:47`: read, then write, in two steps. If tab b stores the typed truth in the same moment as a correction is stored, the later one overwrites the other. Read only, not reproduced; it needs both within one slow save.
3. `hear/indic.ts:15`: any failed start says "probably too little free memory" and blocks the engine until a reload. By reading: without a connection the program for the next worker cannot be fetched, so a later run offline may end this way.
4. Numerals: "5"/"five", "12"/"१२" and "backflip"/"back flip" count as wrong. The page does not say so. "काम"/"कम" is rightly wrong, but "kam"/"kaam" and "did"/"deed" count as the same sound.
5. `doubt/tab.ts`: "Take “Mira”" for "miraako" also takes the ending away.
6. Fixed rules, child lines in Hindi: "ने अच्छा कूदा।" and "और a classmate ने साथ में नाचा।" read badly; the child is right.

## Held
- **Cut into pieces:** 27 sounds from nothing to 180 s: each sample in exactly one piece, none over 20 s. Eight tones in 70 s, four cuts: every word within 0.05 s of its place.
- **Resampling:** six rates, whole or in blocks of 128: same samples, right length. Quality: the loud second is the one named.
- **Corrections:** 20,000 random pairs: undo always back to the first text with 0 changes, saved and opened again the same text, times and lines in order, stricter never marks fewer. A slow or failed save keeps the newest text on the desk (read).
- **Letters:** only the look changes; the kept words are untouched. A word typed over in English letters gets its first letters back.
- **Feedback lines:** 10 lines given to the wrong child or to an unclear "he" or "usne", Hindi, English and mixed: all dropped. No source: dropped.
- **New engine (read):** nothing fetched from the maker without a tap; fixed version, size and SHA-256 checked before each use; the four program files here have the measured hashes; the worker's header allows no address; the recording is stored before the engine starts; a dead or stopped worker is a failed run; the worker ends after each run; licence and notice are there. The numbers on the card agree with `hear-MEASURED.md`.
- Existing unit tests of these files: 348 of 348 passed (16 files). None covers B1 to B3.

## NOT RUN
The real model and its memory (P481's figures were compared, not measured again), browser tests, a real phone, Safari, real voices, coach.
