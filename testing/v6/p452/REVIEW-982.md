MERGE at 415a294b8111ea53df9fc0721617e3757ecc4ff2

**Third look, 30 Dec 2026, only df5f35d73..415a294b8**, one file, `testing/v6/students-roles.spec.ts`. The app is right and the two old tests were out of date.
- **It fits the decision.** `05-DECISIONS.md:747` (P435, PROVISIONAL): an administrator teaches no class, so Feedback begins with none by itself, and a class or child they open still gives that class. The old tests expected the administrator to begin in a coach's class: that is the fault QA-DEF-15095. The first now expects "No class of your own yet"; the second also walks the way the page names, to the same end as before. The coach's expectations are untouched; nothing is weaker.
- **The way works, for the right child.** My own probe: opened through the second child, the saved note is for that child alone and waits for the owner.
- **An academy without any child:** not wrong, only one tap more. "Open Students" leads to "The academy's owner adds the students", so nobody is stuck and nothing can be lost or go astray. Later, not blocking: say that already on Feedback for an administrator, and not "The children in your classes appear here", as they have none.
- **Runs:** the file and my two probes, twice each: 30 of 30. GitHub's full run 52643041130 on df5f35d73: only these two tests failed (212 of 214 in `v6-screens (10)`); every other part passed, among them app-builds, foundation and earlier-screens. The first look should have found them: the draft run does not include this file, and I did not run it.
- NOT RUN: the full run on this head. It must be green before the merge.

The second look, as it was written (MERGE at df5f35d73df172050d7b94cee83a1f16e837f64b):

**Second look, 30 Dec 2026, only the difference affbc84d7..df5f35d73.** It holds the repair of T1 exactly as asked, one backlog row for later items 1 and 2, and this report with its probes. No app code. The test's file: 0 failures in 40 runs, 25 of 25 tests, nothing weakened (one expectation more). Typecheck, `check:docs`, `check:v6`: PASS. GitHub's run on this head was still going when this was written: no part had failed; the full run (not a draft) is NOT RUN and must be green before the merge.

The first look, as it was written ("CHANGES at affbc84d7dc9918d72171f26341e1245b25f0ea7"):

# Review of PR #982, release train 2 (independent, 29 Dec 2026)
**One test must be repaired; no app code.** No blocking fault was found in the app or in the join. Fictional data only. After the repair below, only the changed test needs a look.

## Must be repaired before the full run
**T1. `tests/component/AuthProvider.otherTabs.test.tsx:41` ("told twice of the same change, it opens again once") fails at random.** It is the only failure in GitHub's run 52634393656, `fast-tests (1)` (6,572 of 6,573; `browserless-report` is red because of it). Here it failed in **14 of 30** runs of its file, so a full run is a toss-up. d9bf11c22 has the same code and was lucky.
- **Cause: the test before it, not the app.** "told by the browser while this tab is still looking" ends in a sign-in of another coach, so the app rightly plans one opening (`setTimeout(reopen, 0)`). That test ends without waiting for it. The timer fires in the next test, after the mocks were cleared, and is counted there.
- **Proof 1:** each planned opening was labelled with the test that planned it, and fired 15 ms later. Two were counted in "told twice": one planned by "still looking", one by "told twice" itself.
- **Proof 2, the guard holds:** alone, told 2, 5 and 20 times, by the browser, by the other window and by coming to the front together, answered first to last and last to first, with the timer at 0 and at 15 ms: one opening each time. `live = false` is set in the same step in which the opening is planned, and nothing after it can pass. No real coach gets two openings from it.
- **Smallest repair I accept:** the last line of the test "still looking" also waits for its own opening: `await new Promise(r => setTimeout(r, 5)); expect(fake.reopen).toHaveBeenCalledTimes(1);`. With it: 0 failures in 40 runs, and none with the timer at 15 ms. Nothing in `src/auth` needs to change.

## Verdict 1, the new sign-in code (5e87ac4e2..bc0504b07): the app code is good
| Asked | Found |
|---|---|
| Right coach blocked | No. A request is held back only when its key names another person than the page shows. Page and key come from the same sign-in; a page of nobody, sign-in, renewal and e-mail links carry no such key. After signing in again on that page requests go (tried) |
| Renewal in another window | R1, production build: three renewals beside a half-written message and an open review: no reload, words stay, the review is saved once |
| Endless opening | No. Another coach beside it: one opening, or one more when a sheet was open; then still for 3 s more (R2, R4). Parent page: still too (R5; that page could not load its family from the pretend server) |
| Seen or sent for the wrong coach | Nothing of A was seen by B or sent as B (R2, R3, and the train's own two tests) |
| Lost words at the forced opening | See later item 1 |

**`look-signout.spec.ts:7`: a coach meets nothing.** After signing out the app gives back its own entries in the browser's history (`backStack.ts`, `history.go`). A reload in that same moment is called off by the browser: 50 of 50 when I made the two meet in a plain page. The page then stays as it is, signed out. In the test itself: 1 of 180 tries here, and it stood on the welcome page. At worst a pull to refresh in that instant does nothing, and the next one works. The app's own opening already repeats itself after such a step.

## Verdict 2, the join: good
- Every line each piece added was compared with the train. Missing are only the pretend list of the picture test and one import that #965 made unneeded; the copy file differs because it is generated, and generating it again gives the same file. No removed line came back.
- `toParent`, `inDoubt` and `heldForParent` are word for word those of 3cc8b10a6. `FeedbackScreen.tsx` holds all three sides. No line in `src` comes from nowhere.
- #974 is out: neither head is in the history and none of its code lines is there.
- No test skipped, deleted or made weaker. `auth-session-policy` has one test fewer and the same ten expectations; it now says what the founder decided.
- The merges of records and reports touch only `docs/` and `testing/`. After d9bf11c22 only papers. No key and no AI model name in the difference.
- SQL of #972: files only. Read in `parentplus-dev`: neither 202612253700 nor 202612291000 is in its list. No code asks for anything they bring.

**Words about one child** (C1 to C4, browser): a review with lines about others in English, Gujarati and Hindi: only the child's own line stood in the message, and it went to that parent alone. A listed child typed or added by tap, in three scripts: stopped. **A child on no list, typed or added by the coach, passes the phone** (as designed); the server is asked, and with its refusal the coach reads "Is "Zubin" another child's name?" and nothing goes to the parent. The server's own answer is tested on a disposable database, not on the hosted one.

**Words survive closing and signing out** (production build and shared sign-in): a review saved offline goes once after reopening; an unfinished review is offered with "Continue"; signing out asks first and names a waiting picture; a second coach finds nothing.

## Runs
| What | Result |
|---|---|
| Typecheck; `check:docs`, `scenarios`, `v6`, `qa`, `library` | PASS |
| Unit tests around these places, 121 files; component, 96 files | PASS, 3,473 and 1,091 (the unsteady test passed in this run) |
| Browser, shared sign-in: every offline file, look-signout, stay-signed-in, two-tabs, check-step | PASS, 126 |
| Browser, shared: feedback, feedback-stays, names-late, settings, shared picture, the joiner's P1 to P3 | PASS, 144 |
| GitHub, affbc84d7 | T1 failed; `touched-screens` 1 to 13 and all others PASS; skipped on a draft: app-builds, foundation, v6-screens, earlier-screens, ready-to-merge |
| GitHub, d9bf11c22 | all PASS, the same skipped |

My first tries of R2 and R5 ran out of time through mistakes in the probes; repaired, they pass.

## Later list, not blocking
1. **A half-written message "To parents" is gone when another coach signs in in a window beside it** (R2), without a question; a half-written review goes too, by the older rule of the phone's store. Two coaches must be in one browser, with the second sign-in page opened before the first signed in, or an e-mail link. What was saved stays. Not new in this difference (the message between windows did it already at 5e87ac4e2) and the message was never kept longer than its tab. But the sign-in now belongs to the whole browser, so it deserves to be parked by coach, as saved reviews are.
2. **A half-written message is gone when the page is closed** (R6), as before the train. Now that the coach is still signed in at the next opening it will be noticed; the unfinished review is kept.
3. Signing out in one window does not name a picture, and does not ask about a half message, that waits in another window (P2).
4. Browser storage full while a window renews: the sign-in moves into that window, and the others sign out, now at once. Read in the code, not tried.

## NOT RUN
A real phone, Safari, Android; the hosted login service and hosted name check; the full GitHub run; `npm run check` as a whole; a sound recording under way at the forced opening.
Probes: `probes/982-*.txt`.
