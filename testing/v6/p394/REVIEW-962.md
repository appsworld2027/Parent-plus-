# Review of #962 (faster first opening) by P394

**Verdict: MERGE, for exactly 54cbd3a219269dd34241f20db06d63e79943b3f1** (base 212db82679ad62985c6a6eca53c2ad74187a569b). No blocking finding: no wrong child, no privacy leak, no lost work, no double message, no test weakened. F1 and F2 should be repaired next (`perf/first-open-2`).

## Findings, none blocking
**F1, important. After one second Home uses the last known lesson facts without marking them as old, and a running class then saves its lesson from them.** `src/v6/today/load.ts:95` (`lastTeachFacts`), saved by `src/v6/classes/lesson.ts:108` (`keep`).
- Steps: open Home on Monday (children 3-5); go to Feedback; on another phone the ages become 9-12; on Wednesday, during the class, open Home while `class_lessons` is slow (probe B).
- Expected: no lesson saved until the facts were read. Actual: "Flexible and calm", the lesson for 3-5, is shown and saved (`POST session_plans`). When the answer comes the screen changes to "Animal walks", but the saved record stays wrong.
- Base: in this case it waits and saves the right one ("Find your balance"). On the **same day** the base makes the same mistake (probe B2, same result on both). So the weakness is old and this PR widens it.
- Direction: facts that are only remembered may be shown, never saved from.

**F2, visible. During a running class Home says "We couldn't load this. Try again" while the answer is only slow.** `src/v6/today/load.ts:37` (`NOT_YET.unread`), `src/v6/classes/lesson.ts:113`, card in `src/v6/today/TodayBody.tsx`, stage 8.
- Steps: probe A: class running, no answer for `class_lessons`, wait one second. Expected: still loading. Actual: the failure card; it goes when the answer comes. The base shows all of Home grey, so attendance is now reachable: still better than before.

**F3, small. A late answer of an older read makes the memory drop the newer read.** `src/v6/today/useToday.ts:58` calls `seen.change`, which outdates every read under way (`seenStore.ts`). Shown on the memory alone (unit probe), not in the app. Effect: without a connection Home may show the older read. New with this PR for this path.

**F4, small. When nothing about set-up can be read, the gate opens and the shell no longer asks a second time** (`src/v6/week/start.ts:20`). A new coach with a short break in the line lands on Home, which offers "Tell us when you teach". The base asked again. Shown by unit probe. A coach who finished set-up is not sent back by it.

**Note.** `src/start/fonts.web.ts:1` says 150 KB; it is 133.

## What was tried and held
- Sign out while waiting, late answer afterwards, sign in again with other data: nothing of the first shown (probe C; the test sign-in has the same user id, so "another id" is read in the code only: `seen.forget`, `live`, the time of the read).
- Words typed in Quick note stay when the late answer comes (probe D).
- An answer that never comes: Home stays usable. One that fails with a server error: Home stays, no course claimed or missing (probe E).
- Set-up: another coach, another academy or an answer older than 60 seconds is not used; the gate always asks before the shell. With both set-up questions refused but the class list readable, a coach with no class still lands in set-up (probe G, both versions).
- Academy: asked beside the user, used only after the server confirmed the same user.
- Letters: all five files: 1,186 glyphs and 721 characters each; same character map, outlines, widths and joining rules (GSUB, GPOS); only the empty-box sign `.notdef` differs in how it is drawn. **The font never held Hindi, Marathi or Gujarati letters**, before or after: the phone's own font draws them, conjuncts included, so this PR cannot change them.

## Tests
- Not weakened: `console.spec.ts:15` still checks the first bytes, now per file type; `opening` and `parts` only accept both endings; `class-review-flow` asks for more than before.
- New tests on the base: 2 of the new load tests and 2 of the 3 new sign-in tests fail, `first-opening` cannot start (its module is new). "drops the academy when the user is refused" passes on the base too: it guards, it does not prove. The load test for an answer in time also passes there, as expected. `slow-answer.spec.ts` was not run on the base; probes A, C, D and E show the grey Home there.

## Speed, measured again (robot, 3 runs, median, seconds)
| | base | #962 | builder says |
|---|---|---|---|
| 4G, sign-in | 3.5 | 3.3 | 3.0 to 2.9 |
| 4G, Home, still signed in | 6.1 | 5.3 | 5.5 to 4.8 |
| Slow line, Home | 29.2 | 26.5 | 28.8 to 26.2 |

Same gain; this machine is a little slower. Slow line sign-in: NOT RUN here.

## What ran
- **Robot-tested:** 94 of 94 in the five browser files; 24 unit tests in the two changed files; 7 of 7 sign-in tests; own probes above.
- **Phone-tested:** NOT RUN. **Coach-tested:** NOT RUN.
- **NOT RUN:** the whole suite here; GitHub's v6-screens were still queued at the time of writing; Safari; a connection lost while waiting, in the browser; two sign-ins with different user ids; WOFF2 on an old browser.

Probes: `probe-962-browser.txt` (run as `testing/v6/p394/probe-962.spec.ts`; it prints, read the output) and `probe-962-unit.txt` (run from `tests/`).

## Handover from P394
#955 round two and #958: not started. Start with `testing/v6/p371/REVIEW-955.md` on `review/p371`, F1 to F8, and `feedback-model-probe.txt` there.
