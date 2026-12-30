CHANGES at 4059e8452444fc88668a27c7880be6b21e889417

# Review of PR #974: lessons are saved only from fresh facts (QA-DEF-15088)

Independent review, 29 Dec 2026. One blocking finding: **words the coach has saved can be lost.** Read and run joined with `origin/pilot/development` bc1036b0c (no conflicts, tree 3709dca05).

## Blocking: B1, lost words between the tap on "Save my plan" and the store
`saveOwn` in `src/v6/classes/lesson.ts` first awaits `nowFor` (up to 6 s) and only then calls `keepPlan`, which is what puts the words on the phone. Until then they are only in the open page. Before this PR `keepPlan` came first.

Browser, fictional class, words "Bring the blue rope", tap on Save. The same script on both sides:

| What happens after the tap | This PR, joined | `pilot/development` bc1036b0c |
|---|---|---|
| After 1 s, facts still on their way | nothing on the server, nothing on the phone | on the server |
| App closed after 1 s, facts never answered; opened again | **box empty, words LOST** | words there |
| App closed after 1 s, facts answered after 2.5 s | **LOST** | words there |
| Page frozen (sleep) after 0.5 s, then ended by the system | **LOST** | words there |
| Coach goes Back, taps Leave, signs out, all within 4.7 s | signed out with no question about unsent work; nothing on the server; the words are written on the phone **after** the sign-out (locked to that coach by the outbox's rule) | not run; `keepPlan` stores before anything else |
| Connection drops in the wait | kept on the phone at once, sent later: PASS | already saved |
| Coach goes Back and Leaves, app stays open | words saved after the wait: PASS | PASS |

The wait is as long as the answer of the server, so on a slow phone line this is every Save, not a rare case. The page gives no warning when it is closed. "Leave without saving?" also comes up although Save was tapped.

**Repair that keeps the PR's rule:** put the words in the outbox first, alone or beside the lesson that is already saved, and only then read the facts and set the lesson beside them (`beside` in `outbox/plan.ts` and `besideWords` already do this for words without a lesson). Tests to add: close, freeze and sign out within the wait; words on the phone within 1 s of the tap while `class_teaching` is silent.

## The other questions

| Question | Result |
|---|---|
| Lesson for the wrong class, or from remembered facts of another coach | None found. Remembered or unread facts give no lesson (`nowFor`, `sure`, `guessed`); the memory is emptied when the coach signs out; the write names the class and the version. `old-facts` and `old-facts-coach` specs PASS. Another coach's memory: by reading, no browser run of two coaches |
| A plan saved on another phone in the wait | PASS: that plan stays, the coach's words stay in the box |
| Save cannot stay blocked | PASS: free again after 6.6 s with facts that never answer, words saved; a second Save works |
| Save without a connection | PASS: on the phone after 0.2 s, sent after a reopening |

## Tests on the joined tree
| Run | Result |
|---|---|
| 162 unit and component test files near the changed files | PASS: 1,367 unit, 987 component |
| Typecheck | PASS |
| Browser: old-facts, old-facts-coach, letters-late, opening, prep, teach, try, class, plan, offline, offline-work, seen-offline, two-tabs.offline (215) | 211 PASS; 4 ran over time on a machine with load 20 to 28. Those 4 PASS alone (`class` 58, `old-facts-coach` 22, `plan` 137, `seen-offline` 97) |
| Browser: today, today-faults, today-ahead | 119 run: 115 PASS; 4 picture comparisons (`today` 121, stages 8 and 11) were 5 to 29 px too low on the loaded machine and PASS alone, 8 of 8. The PR names this weakness for stage 8; it shows at stage 11 too |

No test was skipped, removed or weakened; the PR only adds tests. They miss B1: they wait for "Plan saved" before looking.

**GitHub, this head:** everything that ran to its end is green. `touched-screens (8)` is **cancelled**, not failed: its machine needed 17 of the 25 minutes to install the browser, so the tests started at 18:09 and were cut off at 18:17 after 65 of 354 had passed and none had failed. `ready-to-merge` was skipped, because the PR is a draft. The run is older than what was merged into `pilot/development` since, #965 included: a full run on the repaired head is still needed.

## For later, not blocking
1. Words saved alone (version 1), then the class begins and the app puts the lesson beside them without raising the version. If the coach then saves new words from a page opened before that, while the facts cannot be read, the lesson is removed (seen: version 2, no steps) and chosen again later, from later facts. No typed words are lost. `beside` helps only when `base` is 0.
2. As the PR says: a Class or Your plan page left open past the start of the class keeps no lesson until a screen with fresh facts is shown.
3. While Save waits only the button is greyed; nothing says that it is saving.

NOT RUN: Safari, a real phone, web and Android export, the full suites, the speed figures of the PR.
