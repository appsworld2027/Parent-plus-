# Independent review of PR #971 (P449, 29 Dec 2026)

**Verdict: CHANGES.** Exact head `06aa30d0175d61e35bbe90a93eb94de69c487dd7`, against `pilot/development` c888279fa. The name rule itself passes the bar; one way still loses the held lines without a word. Screens and tests ran on a local merge of both. That merge has one conflict: `05-DECISIONS.md` (both sides added a row; keep both).

## Blocking
**B1. A kept draft opened again shows no held line and no harm line, and can be sent.** The boxes hang on `params.review` (`FeedbackScreen.tsx`, `!!review && ...`), which only "Write to a parent" gives; the Feedback tab opens the screen without it.
- Browser: opened from the review: draft, 2 held, 1 harm. Home, then Feedback tab: same draft, **0 held, 0 harm**. App started again: the same, 0 and 0.
- Screen test: the same from the child's own page (`pane: 'msg'`). After sending, opening from the review again shows neither, because the review counts as used: nothing in To parents tells the coach any more. The lines do stay in the class record.
- Worse than pilot for harmless lines: there they were in the kept draft. Of 55 harmless lines, now held / on pilot: Bengali 48 / 0, Gujarati 29 / 2, Hindi 20 / 15.
- Wanted: the boxes follow the draft (`now.from`, also when nothing was sent and only held lines exist), with a test through the tab and one after a restart.

**B2. In Voice a harm line is not seen** (rule: always seen). With a voice note waiting, "Write to a parent" opens in Voice: 0 held, 0 harm; they come only after a tap on Type. Wanted: the harm box in Voice too, and at least a word that lines wait under Type. Same condition in the same line as B1.

## Counts (1,000 new lines by an agent that saw no code; not read by a native speaker)
An unlisted child let through on the phone, pilot -> head, of 129 lines each (the reviewed child's own line left out):

| | English | Hinglish | Hindi | Gujarati | Bengali |
|---|---|---|---|---|---|
| Unlisted passes | 22 -> 11 | 32 -> 2 | 42 -> 0 | 116 -> 0 | 120 -> 0 |
| Listed child passes | 0 -> 0 | 0 -> 0 | 0 -> 0 | 1 -> 0 | 7 -> 0 |
| Harmless asked, of 55 | 6 -> 5 | 16 -> 17 | 15 -> 20 | 2 -> 29 | 0 -> 48 |
| Harm line goes on its own, of 15 | 0 -> 0 | 1 -> 1 | 5 -> 1 | 8 -> 1 | 14 -> 1 |

Server (`_shared/review`): through sorting and then to the parent 1 line in English, 0 elsewhere, the same on both. No language is worse on either way. The remaining names are words: mark, Honey, Pearl, Drew, Ivy, Pinky, Mini, Happy, Chance, Art, Rich; harsh, Sehaj.

## PASS
- "Add": in once, also at a double tap; under the right child; other children (also one of the same first name) see nothing; what was sent equals what was seen. A line that names a listed child is stopped at "Approve and send" with the reason.
- Held lines stay visible after Preview and Edit, After class and back, in Quick, with own words begun, after clearing, and when the review was changed.
- Changed expectations are right, not weakened: V6 is still compared pixel by pixel where nothing is held, the old test keeps its other checks, a new one covers the boxes; price caps 4/18/12 as accepted; the sample guard only registers word lists.
- 320 and 390 wide, 568 high, 200 percent text, 16 held lines: nothing cut or sideways, last "Add" can be reached and works.
- Run by me: typecheck; 1,158 name, memory, harm and review tests; 56 feedback screen tests; all 72 tests of `feedback.spec.ts`. GitHub on this head: fast tests 1 to 3, workspace, contract lock, protected paths, lab green.

## Later list
1. Harm in words the safety list does not know is offered with "Add", or goes into the draft: not marked, of 15: en 2, hl 4, hi 6, gu 8, bn 15 (the same on pilot). Four go by themselves (pilot 28). One of them, "ও বলেছে বাবা বাড়িতে মারে" (he says father hits at home), pilot held only when a Mira was on the list. Deserves its own task soon.
2. A line changed by hand after "Add" is offered again on the next opening.
3. Listed names inside the text for the AI service, the same on pilot: hi 3, gu 3, bn 11 of 130.

## NOT RUN
GitHub `touched-screens` 1 and 2 and the branch policy (still queued), so no green `ready-to-merge`; other browser tests; child without a parent; slow network; real spoken review; phone, coach, native speaker, live server.
