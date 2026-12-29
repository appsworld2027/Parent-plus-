# Review of #965 (perf/first-open-2), round 1, P420, 29 Dec 2026

Head judged: `bc030693d29ee1498108a408e0140a8b7adda33c`. Base: `pilot/development` `1fe13d378`. The reviewer wrote none of this code. Fictional data, robot only.

**Verdict: CHANGES.** One blocking finding (B1). Everything else holds.

## B1, blocking: Home says there are no classes, right after the coach saved them
Where: `src/v6/today/ahead.ts:24` (the only thing that drops the answer asked ahead is sign-out) and `:33` (Home takes it for 10 seconds). The gate asks for Home's facts, then the shell opens "Your week" for a coach with a week that was not finished. The coach confirms it, the classes are saved, and Home takes the facts from before the save. The comment in line 2 ("Set-up or a kept week opens instead: it is not taken, and is soon too old") is not true for a quick coach.

Reproduce: `testing/v6/p420/pr-965-saved-week.spec.ts.txt`, copied to `testing/v6/`, against a production build. Your week kept, app opened again, "Confirm my week", "Your profile is ready", "Looks good".

| | Home 4 s after the review stood | Home after 15 s |
|---|---|---|
| base | "Your classes are ready", next class shown | the same |
| head | **"Let's set up your week. Tell us when you teach."** with 8 class dates saved | right |

It was still wrong 3 seconds later, when the probe ended. In the code nothing asks again until Home is opened anew, the app comes back or the connection returns. Nothing is lost on the server, but the coach is told that the saved week is not there. That is question (a) of this review: something old shown as if it were true.

Direction, not a rule: the app has this rule already. `src/v6/today/changes.ts` calls `seen.outdate('today ')` at every write that changes Home; the answer asked ahead must be dropped at the same place. Watch `coach_onboarding_set`, which the gate itself may send: by the list in `changes.ts` it counts as a change, so it could throw the answer away at such openings and cost the time won. Needed: a test that is red on bc030693d.

## (a) Old, foreign or empty facts, the rest
- Another coach, academy, role or time zone, a second use, older than 10 s, after sign-out: not given. The comparison of who asked, the age, the sign-out and the single use were each taken out of the code: 4 of 4 turn `tests/v6-today-ahead.test.ts` red. `seen.forget()` runs at sign-out and at a change of person (`AuthProvider.tsx:123, 355, 356`).
- Attendance kept on the phone and sent while the app opens: Home says "5 of 6 marked present" on base and head.
- Empty words: a build that has only Home's words and reports each missing one was run through 60 of the 183 tests of six Home and state specs, and 89 of the 118 tests of `today` and `today-faults` (both stopped by my time limit). No word that Home itself asks for was missing. The reported ones belong to files of other parts, and every one of those parts takes all words as its first import.

## (b) A file that does not come
`missing-files.spec.ts`: 8 of 8 pass on the head. Broken on purpose: without the card 7 of 8 fail; with Classes lacking its words and the app opening itself again without a tap 5 of 8 fail. Typed words stand in both cases that the spec covers (sign-in, review).

## (c) The module guard
The four entries are what they claim: `library/home` (puts a list of lines beside the first ones), `identity/languages` (two codes), `sharing/entitlements` (one pure function), `persona/declared` (pure readers and checks). The new "plain entries" test follows everything they bring. Planted one at a time: the server client, `fetch`, a store behind another file, React, the clock: all refused. Not noticed: a store reached under a name put together from pieces, which nobody writes by accident. The guard is worth the same, and for these four it is stricter than for the older entries.

## (d) Phone build
`expo export --platform android` on base and head: both succeed, the same assets (all five TTF letters), the live channel inside both, the stand-in in neither. The app file grows from 10,555,474 to 10,570,133 bytes.

## (e) Seconds, measured again
`measure-opening.mjs`, 3 runs each, base and then head on one machine, seconds, median (lowest to highest).

| | base | head |
|---|---|---|
| Slow line: sign-in | 14.1 (14.0 to 14.3) | 11.6 (11.5 to 11.6) |
| Slow line: Home | 26.3 (26.3 to 26.3) | 18.1 (18.0 to 18.4) |
| Slow line: the lesson too | 26.7 | 21.3 |
| 4G: sign-in | 3.3 (3.1 to 3.5) | 2.8 (2.7 to 2.9) |
| 4G: Home | 5.4 (5.3 to 5.4) | 4.0 (3.9 to 4.3) |
| 4G: the lesson too | 5.6 | 4.6 |

The claims hold. The aim (14 s and 3 s) is not met, as the PR says.

## The new tests fail without the repair
Eleven changes taken out one at a time (four in `ahead.ts`, the limit in `stands.ts`, two around the live channel, four around Home's files and words): 11 of 11 red. The seven changed test files on the head: 55 of 55 pass.
Letters: the one file holds every character of the five; widths equal at all five weights, outlines at most 1 unit of 1000 beside.

## Later, does not hold the merge
- L1 `src/start/Coach.tsx:33`: when Home stands already, `onceHomeStands` calls at once, `stop` becomes what ends the fetching, and is then overwritten by what `onceHomeStands` gives back. After a second sign-in the fetching can no longer be called off. Read in the code, not run; only app files are fetched, no data.
- L2 `ahead.ts`: an answer asked ahead that failed is given to Home as its failure, although a new question might succeed by then. The coach sees the card with Try again. Read in the code and held by the PR's own test; no browser run.
- L3 The text of the PR still says that `module-boundaries` fails; it passes now.

## NOT RUN
A real phone, Safari, a coach; installing the Android build; two coaches one after the other on one phone in a browser (unit tests and code only); the rest of the missing-words run; the full suite (GitHub does it).
