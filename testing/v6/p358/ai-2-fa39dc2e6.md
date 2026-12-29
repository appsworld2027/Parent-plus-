# `v6.6/ai-2` fa39dc2e6, the phone side: MERGE into `v6.6/development`, one MEDIUM before `main`

P358, 28 Dec 2026. What is new since 78804b9fe: `belongs`, `isPerson`, `startsDoing` in `doer.ts`, `more` in `cutUp` of `material.ts`.

## My last MEDIUM is repaired
"Rehan's backflip was good": of 63 ordinary things 10 are sure and 52 a marked guess on Rehan; "tantrum" is a safety word and asked, which is right. People 24 of 24 asked. Names 700 of 700, class of 20: 20; 0 of 154 names leak, run on this commit.

## MEDIUM: the cut takes the fall away from the child
Only in a note over 240 letters without full stops, with a safety word (`material.ts`, `more`). 19 such notes, typed and heard (`probes/fall.probe.txt`), 38 cases: 18 right, 8 at 78804b9fe, so it is better than before, but:
- "rehan climbed the bars **and fell and hurt his knee** and mira was brave" becomes "Rehan: climbed the bars", and in the class "Fell and hurt his knee", injury. No name stands there, nobody is asked, and after Save nobody can tell whose knee it was. The same with "she fell", "landed on his wrist", "gir gaya", "cried a little".
- "rehan and aarav fell down together **and cried** and mira was brave": the question is "You said Mira. Who is it?" with "cried and mira was brave". The short piece sticks to the next child, and the coach is led to put the crying on Mira.

**Repair, tried:** do not cut at "and", "aur", "और" when what follows only goes on: a verb (`doesIt`, and cried, fell, hurt, slipped, landed, gir, ro, chot...) or "he", "she", "it", "his", "her", "woh", "uska". Then 22 of 38 are right, no question names the wrong child any more, and the rest are lines with two children's names, which stay in the class by the rule there was. The other children keep their lines, and all 953 tests of the AI and the sorting pass. Not covered by it: "rehan daud raha tha / aur gir gaya", cut behind "tha" by `PAUSE`.

**Ran:** typecheck clean; 1860 unit, 141 component, browser 141 of 141 (class review, check step). **NOT RUN:** the other suites, real AI, a real phone, Safari.
