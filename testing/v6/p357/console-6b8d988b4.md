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
