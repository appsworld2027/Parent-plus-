# P334: verdict on #913, the app fetched in parts (QA-DEF-1101, builder P329)

27 Dec 2026. Commit judged: `d41a1eed7` (`v6/bl-speed`), against `7f14ab72e`, the state of `v6/backlog-1` it was built on. It holds for this commit only.

## CHANGES NEEDED: one must (K1). Everything else is good to merge.

## Findings

| | Severity | Where | What fails |
|---|---|---|---|
| **K1** | **Must** | `src/start/part.ts:7` and `:14`, `src/start/Later.tsx:34-38` | A request that **hangs** (no answer and no error) is never given up. See below |
| K2 | Low | `src/start/Later.tsx:38` | Marks wait in a tab with its own sign-in, a new version is out, the coach taps Try again. The browser asks "Leave?", because work waits. If the coach stays, the screen shows loading and never the card again. Today and Back still work |
| K3 | Low | `src/start/part.ts:14`, `Later.tsx` `insist` | A "404" the browser has kept is asked for afresh only on a tap. The quiet fetching gets the kept answer each time (17 s watched: 0 requests reached the server), so that part is missing without a connection until somebody taps |
| K4 | Low | `src/v6/shell/registry.ts` | Menu, Settings and with them Sign out are parts. While they cannot come, a coach on Today cannot sign out from the Menu. Before, they could |
| K5 | Note | `docs/engineering/architecture/ARCHITECTURE.md` section 3 | The times end at the sign-in. For a coach already signed in, Today comes 6.6 s sooner on the slow line but only 0.1 s sooner on 4G (below). Should be written there |

### K1 in full
`load()` keeps one promise per part, and Expo's loader keeps one per file. When a request gets no answer, both stay pending.
1. **Try again does nothing.** After 30 s the card "We couldn't load this. Check your connection and try again" appears. The line is good again; the tap sends **no** request, loading shows for another 30 s, and the same card comes back. Seen for Menu (S5) and for the coach's very first part (S6). The server counted one request in all, the hung one.
2. **Everything behind it stops.** The quiet fetching waits for each part in turn. With one file of the first part hung, 70 of 137 files had been asked for after 40 s, and the Menu's never was (S11). So the screens after it do not open without a connection, although the line works. The comment "a part that does not come is asked for again" is not true here.
3. **Opening the app again helps** (S12), but nothing tells the coach so.

Why it stops the merge: before this change a coach on Today needed no further download for these screens. The bar written before the code says "after the line returns, one tap opens the screen". The unit test for a hanging line (`later.test.tsx:30`) only tries the case where the answer still comes.
How often: a phone that says it lost its line ends the request with an error, and that works well (S1). K1 needs a connection that dies silently. I made it with a server that does not answer; I did not measure how often real networks do it.
Repair, for the builder to choose: a time limit in `fetchAll`, so that the next part goes on; and when the person taps while the old request still hangs, open the app again (nothing is typed on that card) or fetch the file another way. Asking `import()` again is not enough, because Expo gives back the same promise. Please add a test with a server that never answers the first time and answers the second.

## What was asked, and what I saw

| Question | Answer |
|---|---|
| Line lost on Today before the rest has come | Today stays. Classes, Students, Feedback and Menu show V6's error card; the bars and the way back work. When the line returns, the open screen comes **by itself** (S1). Before the change these screens opened. The moment lasts about 14 s after Today at 400 kbps and 1.8 s on 4G |
| Anything typed lost | None found. A part is always a whole screen, and the app opens itself again only after a tap on the error card. Half-written feedback, plans, names and registers pass on the split build |
| Work kept on the phone still sent | Yes. The files the three senders need all come with Today (read from the export). Marked with every file of the old version gone: sent (S2). Marks waiting, app opened again: sent (S2b). A file that fails is not taken for a refusal: `refusalOf` finds no database code in it, so the work stays |
| New version, old part gone | Card, one tap, new version, still signed in; never by itself. Repeated by the builder's test |
| A page instead of a script; a kept bad answer | 404 kept for a year: one tap heals it, also with three files of one part (S3, S8). A page of HTML with `nosniff`: healed (S4). Without `nosniff` it is not healed, but `vercel.json` sends that header everywhere |
| `vercel.json` | One line differs: the last rewrite. All security headers, `/admin`, `/c/`, `/open` and the cache rules are the same, letter for letter |
| End of a session, invitation, parent, visitor as the first page | Pass on the split build. An invitation is taken from the address before anything waits. A visitor's and a parent's part missing: card, one tap opens it (S7). "Let's reconnect" comes with the sign-in |
| Native export | One Android file of 8.83 MB (before 8.80), same 15 assets. Exported, not started |
| Four changed browser tests | `coach-types`, `par-open`, `plan`, `today`: seven tests moved to the published build because they block a file that no longer exists in the one-file server. No expectation or time limit was softened. The changed unit and component tests follow moved code, or load the part first |
| Expo's "granular" stops working | I took the setting out and exported: the app still opens for coach and parent, with no page error. `check-first-load.mjs` fails with a clear sentence, so `app-builds` turns red. If Vercel builds with `npm run export:web`, its publishing stops too; I did not look at Vercel's setting |
| Do the browser tests still test what families get | Mostly not the parts: one-file server for all, 13 tests on the published build. So I ran 19 existing spec files, 251 tests, against the split export served with the rules of `vercel.json`: 250 pass. The one that fails (`opening.spec.ts:50`) waits for the browser's "load", which now comes after the font; without that wait it passes on both builds, so it is not a fault of the app |
| Joined with today's `v6/backlog-1` (`a5e40d0f0`) | No conflict; types pass; 980 tests of the touched areas pass (parts, headers, boundaries, deep link, page head, all of `tests/curriculum`) |

**Sizes, my own export:** coach 416, parent 410, visitor 557 KB; before, 1,158 KB in one file. P329's numbers are right.

**Time until a signed-in coach sees Today**, nothing in the browser's store, HTTP/2, this machine:

| Line | Before | Now | All parts here |
|---|---|---|---|
| 400 kbps, 400 ms (one run each) | 35.5 s | 28.9 s | 42.7 s |
| 9 Mbps, 165 ms (four runs each) | 2.6 s | 2.5 s | 4.3 s |

## Seen, no action asked
A visitor's page no longer asks for the newest published course. The database gives those to signed-in coaches only, so a visitor sees what they saw before. A coach who opens their own link in the same browser now sees the shipped course there, as a visitor does.

## NOT RUN
Real phone, real Safari or Firefox, a screen reader, the Android app started, iOS, anything hosted (so also Vercel's real 404 and its cache), the complete suites on my machine (GitHub ran them, `ready-to-merge` green on `d41a1eed7`), the full `npm run check` on the joined tree, the sign-in shared over tabs on the split build.

## How to see it
Export with the test settings of `playwright.v6.config.ts`, copy `parts-missing.spec.ts.txt` to `testing/v6/p334.spec.ts`, then:
`DIR=<export> PLAYWRIGHT_BASE_URL=http://127.0.0.1:18090 npx playwright test -c playwright.v6.config.ts testing/v6/p334.spec.ts` with `node serve.mjs <export> 18090` running. Red today: S5, S6, S11 (K1), and S4 `html-sniff` (not a fault, see the table). `time-to-today.spec.ts.txt` needs `OUT=<folder with old/ and new/>` and a certificate beside it (`c.pem`, `k.pem`).

Branch `review/bl-speed` (start `19b369a2a`, parent `v6/backlog-1`): verdict files only.
