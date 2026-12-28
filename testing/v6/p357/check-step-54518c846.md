# P357: #940, `v6.6/check-step`, 54518c846, second reading

**Verdict: MERGE**, on a green `ready-to-merge` of this commit (running). It holds `v6.6/join` 152bf7215. Only the difference to c06c73966 was read.

| Finding | Now |
|---|---|
| M1 refused at Save for an agreement | Repaired: the server's answer names the child (`details`), who then counts as not agreed; without a name all chosen count as unknown. The warning and "Keep only my words" follow |
| M2 "Keep only my words" kept AI's words | Repaired in the sheet (`wordsAlone`) and after a later refusal (`shown.mine`) |
| M3 a waiting recording could not be seen offline | Repaired: what waits is shown, and that the rest could not be loaded |
| M4 "On Aarav's page" though nothing went there | Repaired: "In Recordings" when no line went to a child |
| LOW 1 to 4 | Repaired |
| LOW 5 (points stay with the first child; the prototype does the same), LOW 6 (focus after Delete) | Open |

Run here on this commit: 82 and 40 unit and component tests of the check step and Recordings, typecheck, `check:v6`, `check:library`. **NOT RUN:** the browser attacks again, the new ring looked at in a browser, 200 percent text after the video page.

#943 (`v6.6/check-step-2`), with the share that was sent, is not handed in yet.
