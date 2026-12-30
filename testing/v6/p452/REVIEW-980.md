# Review of PR #980 by P452 (independent; wrote none of it), 29 Dec 2026

Head `f9cb1fbd2729a211dc27c66287baad16edc4db28` (54ac23b82 and one line more in `check-step.spec.ts`), base `pilot/development`. Judged: what comes on top of #977 (002d5213b), with the join with pilot a47e5a9bf. Fictional data only.

**Verdict: MERGE** (after or together with #977). No blocking finding.

## The questions
| Question | Result | Evidence |
|---|---|---|
| The picture is first on Feedback: After class, To parents, offline, loading, unreadable, no class | PASS | `V66WaitingPicture` tests; `check-step.spec.ts` "a picture that waits"; own probe P1. All six returns of `FeedbackScreen.tsx` and both of `AfterClass.tsx` (the frame, and loading or unreadable) draw `FeedbackHeading` |
| Settings, Access and Privacy ask first and name the picture | PASS | component tests; P1 for Settings in the browser |
| Sign-out offline | PASS: out in 1.0 s, picture freed from memory | P1. `signOut.ts` only reads one value in memory; nothing there can wait or fail |
| Typed words after "Stay signed in" | PASS: message and changed caption both stay | P1 |
| A second coach on the same device | PASS: no picture, no caption, nothing in browser storage, no further request to share | P1, P2, P3 |
| The wrong parent | PASS: child, class and numbers belong to the picture; Feedback on another child changes nothing. Sending code is that of #977, unchanged | diff read; P447's probe for two pictures |
| Join with pilot | PASS: product code of both sides whole; also joins with pilot a8aa622c6 without conflict | `git merge-tree`, tests |
| Tests skipped or weakened | None. The two new waits look at the request itself, so they are stricter | diff read |
| Meaning together with #978 (5e87ac4e2) | PASS: one conflict in text, `05-DECISIONS.md` (keep both sides); no code conflict. #978 ends the sign-in on the phone first, and the picture still goes with it | local join of this head, #978 and pilot a8aa622c6: unit and component tests below, P1 to P3 and `two-tabs.offline.spec.ts` with the shared sign-in |

## Runs
| What | Result |
|---|---|
| Component tests near the change (54ac23b82) | 791 passed |
| Unit tests near the change (54ac23b82) | 838 passed |
| Typecheck, this branch and the join | PASS |
| Browser, picture and sign-out: the picture and caption tests of `check-step`, `parent-shared-picture`, `two-tabs`, `look-signout`, `settings`, `access`, `password`, `feedback` | PASS, after repeats. Six tests in the first run and some later ones ran into the 30-second limit or a crashed page while this machine was out of memory (several agents). Repeated singly, or green on GitHub on this head |
| Join with #978: component 550; unit (auth, picture, outbox, store) 312 passed; browser 5 of 5 | PASS |
| GitHub on f9cb1fbd2 | fast-tests 1 to 3, all 11 touched-screens, contract-lock, guard, branch-policy, lab, validate: success. None failed. Skipped because it is a draft: v6-screens, earlier-screens, app-builds, foundation, ready-to-merge. On 54ac23b82 three parts were cancelled by the new push |

## Later list (not blocking)
1. **Two tabs, and #978 makes it common.** With a shared sign-in, signing out in tab B asks nothing about a picture that waits in tab A, and A loses it (P2: the sentence is there 0 times). Today only on the preview; with #978 also in production. Right for privacy, but "every Sign out asks" holds for one tab only. Smallest step: tabs tell each other that a picture waits.
2. **"Let's reconnect", Back, "Sign out?"** says only that a connection is needed to sign in again. Drafts stay there, a waiting picture does not, and this is not said (`Reconnect.tsx`, read, not run). Rare: the academy could not be read again.
3. With a shared sign-in, a tab that missed the sign-out wakes when another coach is signed in. The app reloads, the browser asks, and "stay" leaves the bytes in memory behind the welcome page until the next sign-in (P3). Never shown, never sent.
4. A coach who opens another academy still sees the picture of the first one. It would go to its own child, but the phone checks the caption against the names of the other academy; only the server then asks (read, not run; also before this PR).

## NOT RUN
Real phone; hosted server; screen reader; the full `npm run check` and the whole browser suite here; later items 2 and 4 in a browser. The practice account's question does not name the picture.
Probe: `waiting-picture.probe.ts.txt` (P3 needs `V6_SHARED_SIGN_IN=1`).

## Where the results were taken (checked again afterwards, from the logs)
The scratch folder `p452join`, overwritten by another helper at 19:24:21 UTC, was **not used by this review**; no result here is void because of it.
- This PR alone: component (start 19:04:02), unit (19:13:39), browser and probe ran in this review's own worktree, as their logs name it. Typecheck was run again there on f9cb1fbd2: 0 errors.
- Join with #978: another folder, `join`, made from Git by this review (f9cb1fbd2, 5e87ac4e2, pilot a8aa622c6). It was looked at after 19:24:21 and before its tests (start 19:51:40): at its own commit, no file changed.
