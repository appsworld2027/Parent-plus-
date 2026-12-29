# First opening: how it is measured, and what the code shows (P373, 29 Dec 2026)

**State (P379, 29 Dec 2026): measured by a robot, never on a real phone.** Median of 5 runs, seconds:

| | slow line, before (67db1dc52) | after | 4G, before | after |
|---|---|---|---|---|
| Sign-in can be used | 16.0 | 14.1 | 3.0 | 2.9 |
| Home of a coach still signed in | 28.8 | 26.2 | 5.5 | 4.8 |

Done: 15058 (Home waits 1 s for the lessons, then opens and fills them in); the set-up question once; user and academy side by side; the app's parts asked for at once when a sign-in is kept; letters as WOFF2 with every character (133 KB, TTF 216 KB).
Still open, in this order: (1) the facts of Home asked while the gate asks (about 0.4 s on 4G, 0.8 s on the slow line; the facts must be dropped when the shell opens set-up or a kept week instead of Today); (2) the slow line waits for bytes: 256 KB first file, 130 KB coach part, about 600 KB app with Home: what of these is not needed for the first screen.
The served files are gzip here; the live site may pack them smaller.

## How
Build as the live site (settings as in `testing/v6/productionSite.ts`), then `node testing/v6/p373/measure-opening.mjs <export> 5 slow,4g --detail`. Chromium 390 x 812, processor slowed 4 times, new context for each run (nothing cached), 400 kbps with 400 ms and 9 Mbps with 165 ms, invented data, 5 runs, median. Open means: the e-mail field can be used (`signin`); Home stands with its classes and nothing loads (`today`, coach still signed in). `--slow=class_lessons` lets one answer take 9 seconds (15058). Measure before and after alone on the machine.

## Read in the code, not yet measured
1. One after another for a signed-in coach: first file, coach part and letters, `getUser`, `academies`, set-up check, shell start, the facts of Home. `src/start/Coach.tsx` fetches INSIDE and then HOME, only after the coach part is there.
2. The set-up check (`checkHomeGate`) is asked twice in a row, each one or two requests: `src/onboarding/HomeGateMount.tsx` and `src/v6/week/start.ts`. Neither file belongs to this lane: the orchestrator was asked.
3. Letters: five TTF files, 216 KB compressed, and nothing is drawn before they are there (`App.tsx`). As WOFF2 with every character 153 KB, with Latin and signs only 118 KB (made with fonttools). The licence names no reserved font name. For the web only; a phone app keeps TTF.
4. 15058: `loadTodayRows` (`src/v6/today/load.ts`) waits for `loadTeachFacts` with everything else, so a slow `class_lessons` keeps Home grey. `loadTeachFacts` already has an answer for a failure (the last good one, else `unread: true`); a slow one needs the same after a short wait, and the real answer must follow by itself.

`getUser` and the academy stay the gate: anything asked earlier may be shown only after both have answered.

## Repair after the review of #962 (P402)
Findings: `testing/v6/p394/REVIEW-962.md` on `review/p394`.
- **F1.** Lesson facts that are only remembered carry `teach.remembered` (`src/v6/classes/teachFacts.ts`). They are shown; `src/v6/classes/lesson.ts` never pins or settles a lesson from them. That covers: slower than one second; Home opened again the same day; asked again after coming back to the app or after a lost connection; an answer that was refused. The answer never comes: nothing is saved, the next opening asks again. An answer about ages or kit (`freezeTaught`) first reads the facts again.
- **F2.** `teach.waits`: nothing is known only because the answer is slow. No failure is shown until it failed.
- **F3.** A late answer goes into the memory with `seen.fill`, which leaves a newer read under way alone.
- **F4.** Where the gate opened because nothing could be read, `week/start.ts` asks once more.
- The Classes screens (`useClasses.ts`) mark their last rows the same way; the student screen names only classes still to come, so it saves none.
- **Open, old, same on the base:** a Home left open in the foreground saves, when a class begins, from its last read.
- **Speed, robot, seconds, median, 54cbd3a21 and then the repair:** slow line, 5 runs: sign-in 14.4 / 14.4, Home 26.5 / 26.6. 4G, 5 runs: sign-in 3.4 / 3.3, Home 5.6 / 5.8; Home again, two rounds of 8 runs each: 6.5 and 7.1 / 6.5 and 6.1. No difference beyond noise. This machine is slower than the one of the table above; the base was not measured again.
- **Checked:** the new browser tests fail on 54cbd3a21 (it saves the lesson for the old ages) and pass here. NOT RUN: a real phone, a coach, Safari.
