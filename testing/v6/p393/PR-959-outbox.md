# PR #959, nothing saved offline is lost (P382): round one

**SHA e39a29e90** into `pilot/development` 212db8267. Independent reviewer 4 (P393), 29 Dec 2026. Wrote none of the code. The PR was still a draft: a later head needs only its difference checked.

**Verdict: MERGE. No blocking finding.** It does what 10-V6.6 asks (row "Offline at Save": the browser's local storage) and what S-46, SS-05 and SS-06 say (locked to its coach, seven days). Both causes are repaired: the place, and the deletion by a page opened with nobody signed in.

## Findings, none blocking
1. **Seven days are counted from the last start of the page, not from the last time the coach was there.** `here` is only written by `refresh` (`outbox.ts:98`), at the start and when another tab changes the store. **Repeat:** keep a review offline, or have one refused; leave the page open for 8 days without a reload; close it; open the app with nobody signed in. **Expected:** the words stay seven days from now. **Actual:** deleted at once, without a word. Tests A8 and A13. Rare, and on the base every closed page lost the work. Repair: write `here` also when the app comes to the front (`back` in `live.ts:87`).
2. **The words promise a little too much.** "Kept on this phone. It saves by itself when you’re online" (`KEPT`, `live.ts:20`). On the live address a closed page also ends the sign-in: it is then sent only after this coach signs in again, and is deleted after seven days. No screen says so, and the browser's question on leaving is gone. For the orchestrator: a few words more, or solve it with the founder's answer on staying signed in.
3. **Another coach's work can go when the phone refuses to write:** `wipe` (`outbox.ts:104`) removes everything when its own write fails. **Repeat:** Ana's review waits, Ben signs out, every `setItem` throws. Test A4. The same rule is on the base for shared storage; a smaller text over a larger one normally fits, so I could only force it.
4. Two tabs that save in the very same instant in a browser without locks (Safari before 15.4): one of the two is lost (test A5). One after the other is right (A12).
5. Four `outbox.*-open` lines are unused in `lanes/outbox.en.json`. The builder says so.

## What holds
| Attack | Result |
|---|---|
| The 25 new tests on the base | 19 fail, as they must; all pass on the PR |
| Coach changes in the same tab during a send | the next item is not sent under the other coach; it waits for its own |
| Closed during a send whose answer is lost, then more notes on the same class | one review on the server model, each note once |
| Signed out and in again during a send | one review, no refusal |
| Refused review of Ana, then Ben signs in and out | Ben sees and is asked nothing; Ana has her words |
| Two tabs, with locks | one review, both notes |
| Damaged or odd stored data (4 kinds) | the app opens, new work is kept and sent |
| Storage refused | online saved, offline said, never "kept" |
| Work of the older version, two coaches, one signs out | the other one's stays |

**Changed tests:** "names go when the service ends the session" now says "names stay, locked". That is a changed rule, not a weakened test: S-46 (point N3) and SS-05 ask for it, and chosen Sign out still asks and removes. The sentence of 23 Dec in the outbox README is replaced there.

**Robot-tested:** 17 own attacks (13 pass; the four others are findings 1, 3 and 4), 59 outbox tests in four files, type check, `check:library`, `check:v6`, `check:docs`, `check:scenarios`: 0 problems. The changed screen test file: 10 pass. Browser (Chromium, 390 wide, invented server): 41 of 41 pass in `offline`, `offline-work`, `reconnect` and `class-review-flow`, chosen by name (offline, connection, reload, kept, closed, 15068), with the two that close the page and sign in again.
**NOT RUN:** the full check (the builder's), the real server's `save_class_review` (a model stood for it), two coaches after each other in a real browser, `V6_SHARED_SIGN_IN=1`, the Android app. **Phone-tested: NOT RUN. Coach-tested: NOT RUN.**

**To repeat:** copy `pr-959-outbox.ts.txt` to `tests/p393/outbox-attack.test.ts` in a worktree, `npx vitest run tests/p393`.
