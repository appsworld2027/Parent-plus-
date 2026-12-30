# PR #967, the right class for a recording (QA-DEF-15085), round one

**Judged: 2ce4e06825823fe8a19fa97dbf749a5d973e26e9.** The pull request also carries #958 (d9c0f66b1), which must be merged first and was reviewed by P398; I judged the ten files on top of it. Independent reviewer (P413), 29 Dec 2026. Wrote none of the code.

**Verdict: CHANGES, for one reason:** when the staff list cannot be read, the other coach's class is still offered, also when the app already knew better.

## Blocking
**B1. A failed staff list means "nobody else teaches here".** `src/v6/classes/load.ts:42` turns the failure into "not known", `src/v6/classes/model.ts:45` then marks no class as another coach's, and `around.ts:12` and `useReview.ts:23` offer all of them.

Reproduce (`pr-967-staff-list.spec.ts.txt`; Chromium, 16:45; the owner has Beginners 4 to 5 PM, another coach started Intermediate at 4:40):
| Staff list | The recording is offered |
|---|---|
| works | Beginners: right |
| read by Home, then fails once | **Intermediate: wrong** |
| fails always | **Intermediate: wrong** |

- In the second case the page has the right class from Home and changes to the wrong one when the server's rows arrive (`pr-967-around.tsx.txt`).
- The check page has **no way to choose another class**, and names the class only after "Class" is tapped. The children and activities offered are then the other class's.
- The builder names this weakness in the PR. It is no worse than the base, but it is the fault this PR is to end, and a single failed request is ordinary on a phone.

**Repair, small:**
1. Not known is not "nobody". Keep the last list known for this coach and academy: the previous rows, or Home's `team`. That settles case two.
2. Never known: ask once more, then offer no class, except where the answer needs no list (an invited coach reads only their own groups; an academy with one group). A coach who works alone loses the offer only in that rare case. If the orchestrator prefers the builder's choice here, it is a decision to write down in `05-DECISIONS.md`.

Done when both wrong rows above are no longer Intermediate.

## Later
1. **The class list now waits for the staff list** (`load.ts:42`, no time limit): answer after 1.5 s, classes after 1.5 s (base: at once); no answer, no classes on any screen that reads them (`pr-967-slow.ts.txt`). Other reads there wait the same way. A short limit fits well with the repair.
2. Feedback, To parents has the same weakness (15089). Named by the builder, not in this PR.
3. The 30-minute early start follows the phone's clock (15086). Same.

## What is right
| Case (hook, base against head) | Base | Head |
|---|---|---|
| Own class runs, the other starts early | other's | own |
| Own class just ended, the other's runs | other's | own |
| Both ended, the other's later | other's | own |
| Own class 4 days ago, the other's runs | other's | own |
| Own class later today, the other's runs | other's | none |
| Coach without a class, the other's runs | other's | none |
| No connection, Home knows the staff | other's | own |

An invited coach cannot be offered another's class: the database's rules give them only their own groups and their own staff line (read in `202612070320` and `202612051510`, not run on a database).

## What ran (robot)
- The PR's new tests on the base: 7 unit and 4 component tests fail, as they must. On the head: 23 of 23 and 30 of 30.
- Browser: the PR's 2 new tests pass; my 3 as in the table.

**NOT RUN:** full check by me; the other browser tests; a real server with two real accounts; an academy admin who records. **Phone-tested: NOT RUN. Coach-tested: NOT RUN.**

## With #958 merged (9f34f173f)
The merge is clean. My probes on the merged code give the same answers as on 2ce4e0682, the early start that #958 allows included: B1 stands. The verdict stays CHANGES.
