# `v6.6/console`: 6b8d988b4 and 272dd512a, CHANGES NEEDED, two HIGH

P357, 28 Dec 2026, against d46792e97 (QA-DEF-15043 to 15046).

## Findings

**HIGH 1 (6b8d988b4, `src/v6/review/quiet.ts`): "Try again" does not try again.** A service that said OFF or SETUP is not asked for an hour; one that was lost twice is not asked for 10 minutes, also when the connection is good again. The button is there and does nothing; only a reload helps. `wakeServices()` is called by no code of the app.
- Red: `testing/v6/class-review-flow.spec.ts:89`, 5 of 5 on 6b8d988b4; 5 of 5 pass on d46792e97. A unit test of mine for two lost tries and then a good line is red too.
- Repair: the coach's own tap on Try again always asks (wake there, in the review and in the video's notes), and the returning connection wakes too. Do not change the browser test.

**HIGH 2 (272dd512a, `src/start/parts.ts:11`): every first V6 screen waits for the old font again.** The line, and all that uses it, is the same as in fc9855013, where I measured Record at 10,481 ms instead of 163 when the font does not answer. It was taken out in 0622f98da on `v6.6/check-step-2`, whose browser test "no first V6 screen waits for the font" will go red when the two are joined. By comparing the code; not measured again.
- Repair: V6 parts do not ask for that font at all; only `EARLIER` does, with the list. Then the wrong address is gone (15043) and nothing waits. The new `console.spec.ts` expects both font families on a coach's way; that expectation has to follow.

## No findings
- **Sign-in without `lock`.** The old lock worked inside one tab only, so nothing changes between tabs. Inside a tab `storage.ts` has its own queue, so a read never meets a half-written sign-in.
  - B signs in while A's refresh is on its way: B stays.
  - No connection for 6 and for 40 seconds during a refresh: the sign-in is kept and comes back, in the same time as on d46792e97 (about 86 seconds for both cases together, waits included).
  - Two tabs, sign-out, password link: 22 browser tests with the shared sign-in pass; per tab `password` and `look-signout` pass.
- `useIdentity.ts`: `select('*')` on the coach's own classes, for the coach only. I found no column rights on that table in the candidates.
- `vercel.json`: a font address gets no page; `/ttf` and `/x.ttf/y` still do.
- The pictures without `accessible={false}` (272dd512a): right by reading.

## Ran
On 6b8d988b4: typecheck clean; 696 unit and 180 component tests around the change pass; browser 22 pass (shared), 50 pass and 1 fails (per tab: `password`, `look-signout`, `class-review-flow`).
NOT RUN: any test on 272dd512a, the hosted database and sign-in service, the rewrite on Vercel, Safari, a real phone, the full suites.

---

# Second reading, dea2c3575: CHANGES NEEDED, one finding left

**HIGH: every signed-in coach still downloads the old font, before Today is there, and the branch's own new test is red.** `src/start/Coach.tsx`, `Ahead`, fetches `EARLIER` ahead with the V6 parts, and `EARLIER` still carries `withLetters` (`src/start/parts.ts:28`). No V6 screen waits any more, but the 408 KB come at the start, beside Today's own data.
- Seen in the browser: the font is asked for 1.9 seconds after the start, Today is there at 2.2 seconds.
- Red: `testing/v6/console.spec.ts:21` "a coach: signed out, signed in, every tab and the menu", 7 of 7 runs.
- Repair: fetch `EARLIER` ahead without its letters, and ask for them when a screen of the earlier app is really opened. Do not loosen the test.

**Repaired: "Try again".** The coach's tap asks at once, in the review and in the video's notes, and the returning connection wakes the services. `class-review-flow.spec.ts` passes unchanged. **Repaired: the wait.** P350's test "no first V6 screen waits for the font" passes here with the font held back.

LOW, may stay: after two lost tries the first tap in another recording or class still gets the old answer, and only Try again asks; sorting falls back to the fixed rules for up to 10 minutes without saying so. By reading.

Ran on dea2c3575: typecheck clean; 749 unit and 138 component tests around the change pass; browser: 37 pass and 1 fails (`console`, `class-review-flow`), then the failing one 6 of 6 red.
NOT RUN: the full suites, the hosted services, Safari, a real phone.

---

# Third reading, 7035934ba: MERGE, no findings

`EARLIER` is fetched ahead without its letters; they are asked for when an earlier screen is opened, and nothing waits. On a coach's way the old font was not asked for in 12 seconds after Today. Ran: typecheck clean, 9 unit tests (fonts, quiet), `console.spec.ts` 21 of 21 (three times each), "Try again after a failure" passes unchanged.
NOT RUN by me: the full suites (P365 runs them; they must be green before the join), hosted services, Safari, a real phone.

---

# Fourth reading, d4d263557: MERGE, no findings

7035934ba joined with v6.6/last aa443602f. Compared with the automatic join, only the import lines of `CheckView.tsx` (both sides kept, the call in `fill()` is there) and the backlog row differ. It joins cleanly with walk-check 13506fbe1 and capture 81be9d7ce now.
Ran on d4d263557: typecheck clean; 336 component tests (`V66*`, `Auth*`); 12 browser tests (console, Try again, the guess, the unread class), all pass.
NOT RUN: the whole unit suite on this commit (P365 says so too: GitHub must be green), hosted services, Safari, a real phone.
