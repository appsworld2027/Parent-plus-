# PR #960, voice to correct notes: the last hole

**Judged: 0b9e6ad9921fea2dd5da672ed13a181358878ce5**, only the difference from 15ce80f19. Independent reviewer (P413), 29 Dec 2026. Wrote none of the code.

**Verdict: MERGE, once GitHub's `ready-to-merge` is green.** No blocking finding.

## The core questions
| Question | Answer, with the run behind it |
|---|---|
| Can a badly heard word become a clean note or a ticked child? | Not by any route found. Real sheet, reloaded, unsure line removed, "Sort my words again": base **ticks** Rehan without a mark, head leaves the line open, a guess, all words unsure. Untouched and edited lines keep their marks on both. |
| A "not" that only one listener heard | 3,136 generated lines in English and Hindi, two and three children, every place of the "not": base ticks 1,568 turned lines, head **0**. |
| Is a clear note held back, or called "no words"? | Same words from both: 0 lines held back. The difference does not touch when "no words heard" is said. |
| Is anything typed or said lost? | No. In every sort-again run the added words arrive and are sure. |
| A line to a parent without a mark? | Every differing line in the 26 "not" pairs, both ways round, carries unsure words or the other wording in the parent draft, too. |

P400's 36 pairs, base against head: only four lines changed, all from ticked to open, as intended.

## Later, not holding the merge
1. `src/v6/review/work.ts:137`: `ready()` calls `heardIn(from.lines)` **without** the full words; `again()` passes them. Called that way, a removed doubtful line comes back ticked and unmarked, a harm line too (`pr-960-reload.ts.txt`, lines "gone+add"). I found **no button that leads there**: Record's hand-over empties the words first (`draft.ts:63`), and the run through the sheet is right. Pass `from.mode === 'write' ? '' : from.words` there as well, before somebody adds such a button.
2. Forms the "not" rule does not know (`turned.ts:3`): "cant", "didnt" without the apostrophe, Gujarati "નહોતો", "hardly", "without", "nobody", "unhappy". Those lines stay ticked, with their unsure words marked. "નહોતો" is everyday Gujarati: add it first.
3. "Rehan did cry. Mira did not cry." against "Rehan did not cry. Mira cried.": Rehan's line stays ticked, "did" and "cry" are marked, but the other wording is not shown.
4. A removed line of one single word comes back without a mark (`prepare.ts`, `heardIn`, the "one word alone" rule). Read in the code, not run.

## Do the new tests bite?
On 15ce80f19: 14 of the new unit cases fail, and "reloaded, then Add more" in the sheet fails. "Reloaded, then another recording from Record" **passes on the old code too**: a guard, not proof. The "Add more" sheet test sets the draft by hand to a state no button makes (point 1).

## What ran (robot)
`v66-two-ears` 72 of 72; `V66Review.interact` 45 of 45; typecheck clean; own probes on head and base (`pr-960-*.txt` here).

**NOT RUN:** full check by me; browser by me (GitHub's screens were still running when this was written); live listeners and the live function. **Phone-tested: NOT RUN. Coach-tested: NOT RUN.** No native speaker has read the Hindi or Gujarati.

## The join, 29 Dec 2026: MERGE on d717b056765409f0c3d94ff7e258a50de78f0a32
0b9e6ad99 joined with `pilot/development` 9f34f173f (#958). I made the same merge again: only `VoicePanel.tsx` and the made file `copy-seed.json` differ from the automatic result. `read()` keeps #960's body (marks kept, the recording goes only when its words are with the coach) and #958's catch (no message while the service rests; the recording still waits). `build-copy-seed.mjs` gives the same file again. Typecheck clean; 293 unit and 13 component tests pass. NOT RUN: browser on the joined head by me, full check by me.
