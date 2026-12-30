# Review of PR #977 by P447 (independent; wrote none of it), 29 Dec 2026

Head `002d5213b87b2b96d60176ae6d91bf9915dd5485`, base `1f0d8b5cae4209f6b0fc1b49b1f212aa135e5f60`. Fictional data, disposable databases.

**Verdict: MERGE**, once the GitHub check still running (`touched-screens`) is green. No blocking finding.
**#972 becomes SAFE TO APPLY once this app is live: YES** (202612253700, then 202612291000). The reason to wait (P436, finding 1) is gone: every caption the new SQL refused could be answered or changed, and then went once. Merged is not enough; it must be the released app. P436's findings 2 and 4 (class name becomes "Your class"; a child's card says "Check the connection") stay on the later list; not tested again here.

## Later list (not blocking)
1. **"It waits on Feedback" leads to a page that does not show it.** Feedback opens on "After class"; the picture stands only under "To parents". Proof: `screen.probe.ts.txt`, "offline": count 0 on After class, there after one more tap. The builder's test does not see it because its helper `tab()` taps "To parents" itself. Do this first: the picture is in memory only, so a coach who does not find it can lose it. Smallest step: show the waiting card on both panes.
2. Feedback opened without a connection shows no waiting picture until the connection is back (same probe). Nothing is lost.
3. **Memory only: yes, a later defect.** If the phone ends the app, the still picture and caption are gone; the recording is safe. Not blocking: before this PR they were lost at every refusal, and the browser asks before the page closes (run). Keeping them on the phone is a privacy decision (V6-R-77).
4. Signing out drops a waiting picture without a word about it. Right for privacy; one sentence would help.

## Captions beside a listed Rehan (the app's own `inMemory.ts` and `service.ts` on PostgreSQL 16, for one child and for a class)
| Caption word | SQL as it is now | With the files of #972 |
|---|---|---|
| Reehan (the phone asks too), Reehanji, Reehans, Reehanbhai | goes, not asked by the server | P0409, the word is named; answered; shared once |
| Rehaan, Rehanji | asked; answered; shared once | the same |

## Results
| Question | Result | Evidence |
|---|---|---|
| Nothing reaches a parent unanswered; same picture and numbers afterwards; recording saved once | PASS | `sql.probe.ts.txt`, 34 of 34, twice on fresh copies |
| Caption changed after an answer; second refusal with another word | PASS: asked again, not sent | same |
| Answer for one child used for another child or the class | PASS: refused again. The same child and words within 10 minutes need no new answer (older server rule) | same |
| Words cannot be read; offline; double tap; last answer lost | PASS: "not known" is never "none"; one share at the parent | same, and `screen.probe.ts.txt` |
| Two pictures waiting; Feedback on another child | PASS: each names its parent and goes to its own child | both probes |
| Sign-out, another coach on the same phone | PASS: dropped at once, sending stops, nothing in browser storage | both probes; the second coach's sign-in itself was not clicked |
| Two changed service expectations, fixtures | PASS: right, stricter (`ask` added); `batch` is the class the server now needs. No test removed | diff read |
| Builder's tests catch mistakes | PASS: 5 of 5 deliberate mistakes caught | separate copy of the head |
| 320 by 568, also 200 percent text; keyboard only | PASS: nothing over another or out of the page, buttons reachable. With 300 high (keyboard open) the caption is seen, narrowly | `screen.probe.ts.txt` |
| Builder's tests for this change | PASS: component 43; service and model 46; both picture tests of `check-step.spec.ts`; typecheck, check:docs, check:v6 | run here |
| GitHub | fast-tests 1 to 3, contract-lock, guard, lab, validate: success. None failed. Not finished: `touched-screens`, `browserless-report`, one `branch-policy`. PR is a draft: the full run was skipped | read 29 Dec |

## NOT RUN
Real phone and its real keyboard; hosted server; real file store; PostgreSQL 17; the full `npm run check` and whole browser suite; a coach who changes academy while a picture waits; captions in other scripts.
