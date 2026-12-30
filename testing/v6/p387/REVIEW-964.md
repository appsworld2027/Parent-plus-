# Review of #964, the missing "Saved", QA-DEF-15076 (P387, 29 Dec 2026)

**SHA c30a64c9b. Verdict: MERGE, when the full GitHub run on this SHA is green. No blocking finding.**

## Does the cause explain the red run of #954? Yes, as far as a recording can show it
- Recording of job 162400745364: "Added to your page" is first seen at 456.88 s and gone between 459.15 and 459.23 s, which is its 2.3 s. The Save was running just then (button grey from 458.98 s until after 459.29 s). No "Saved" in any later picture.
- The save went through: at the end the public page reads "6 – 9 years", and "Saved" is asked for only after that step.
- So the older message ended while the save was finishing. That the two met within the same few milliseconds is a conclusion, not something the recording measures. No other cause was found that leaves the save done and the word missing.

## Own proof in the real screen, not the builder's script
The older message's timer was held and let go 0 to 20 small steps after the server's answer, for a save and for a refused publish: 22 cases on each version (`toast-probe.txt`).
| Moment | Before (ad7ceaf80) | After (c30a64c9b) |
|---|---|---|
| 2 steps: asked for, not drawn yet | "Saved" and "not changed" **never appear** | both appear and stay |
| 3 steps: just drawn | both appear and **vanish at once** | both appear and stay |
| the other 18 cases | appear and stay | appear and stay |

Two earlier versions of this probe never let the timer go; their green results were thrown away.

## Diff
Three files. The timer now removes only its own message; removing by source and removing everything are as before. All callers of `dismiss` were searched: none depends on the old behaviour. No test was changed or weakened; the 6 new tests fail on the old code and pass on the new. No privacy effect.

## Listed, not blocking
- "Your page was not changed" leaves by itself after 2.3 s, though `Toast.tsx` says that a failure stays until dismissed (the builder names it too). A coach who looks away misses it. Needs its own number.

## Robot-tested
22 of 22 own browser cases after the repair, 18 of 22 before; component file and typecheck on this SHA: PASS.
## NOT RUN
The complete unit and browser suites here. On GitHub the first full run of this SHA was cancelled and a new one was still queued at the time of writing. Phone-tested: NOT RUN. Coach-tested: NOT RUN.
