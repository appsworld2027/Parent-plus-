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

## Second step (`perf/first-open-2`): what is loaded, and what can go (P389, 29 Dec 2026)
**The plan as it was written; what became of it is under Result below.** Before, on 54cbd3a21, same robot, median of 5, on this machine: sign-in 14.6 s slow line and 3.3 s 4G; Home 26.6 s and 5.5 s. Compare the result with these, measured on one machine. Aim: Home under 14 s and under 3 s.

Compressed, before Home: first file 257 KB, coach part 144, `INSIDE` 269, `HOME` 229, letters 133. Found with `what-brings-it.mjs` (sizes below are not compressed).

| What comes and is not needed for Home | KB | How it can go | Whose file |
|---|---|---|---|
| Set-up, invitation, assistant (`src/auth/inside.ts`): only for a coach without an academy or with an invitation | about 110 | A part of its own; `HomeGateMount` and `RemovalWatch` go with `HOME`. Nine component tests load `INSIDE` first | this lane |
| `Launchpad`, by `HomeGateMount`: only before V6 | 15 | `later()` | this lane |
| Picture, PDF and QR makers, identity: `TodayScreen` takes `sharingEntitlements`, `useToday` takes `markSeen` from the big index files | about 170 | Import `sharing/entitlements`; `markSeen` from `experience/service`, which still brings `persona` | this lane |
| Saving a week, by `week/start.ts`: only `keepWeekAhead`, which nothing waits for | about 50 | Fetch it when it is called | this lane |
| `CaptureSheet` in `shell/SheetArriving.tsx` | 13 | Needs a light stand-in with the same look | this lane |
| Sending, spellings, the bell's questions in `TodayScreen` (`actions`, `names/Spelling`, `growth/notifWaiting`, `students/service`) | about 40 | Fetch behind Home; `approve` waits for them, and says "not sent" when they cannot come | this lane |
| Three courses and the check of a course (`curriculum/index.ts`), by `coachType/lines.ts:2`, `coachType/useCoachEntry.ts:3`, `persona/derive.ts`, `identity/copy.ts` | about 160 | Import from `curriculum/lessons` where that is enough | **others: ask** |
| The rules that sort a review, by `review/drafts.ts:7`, which needs only `rootOf` from `draft.ts` | 66 | `rootOf` and its type in a small file | **others: ask** |

Stays: the name check (`childNames`, `unicodeData`, about 170 KB). The planner checks every text of a lesson with it before Home shows the lesson, and it protects children.

- **Small files.** Home waits for about 70 files, most of 1 or 2 KB. The measuring server speaks HTTP/1.1, six at a time, so on 4G they cost round trips; a server with HTTP/2 suffers less. Expo has no setting to join them. There are as many as there are combinations of parts in `parts.ts` that share code: a part that is only asked for from inside `HOME` (for example `EARLIER`) adds none.
- **Tried, not kept:** Expo's tree shaking (`EXPO_UNSTABLE_METRO_OPTIMIZE_GRAPH=1 EXPO_UNSTABLE_TREE_SHAKING=1`) saves about 50 KB compressed in all and is experimental; `sideEffects` in `package.json` adds nothing.
- **Not looked at yet:** letters by script (`unicode-range`; the files hold no Hindi or Gujarati, to be confirmed), the parts of Supabase that may be unused (realtime, storage), and Home's facts asked while the gate asks (about 0.4 s on 4G, 0.8 s on the slow line, estimated).
- **Estimate, not measured:** the rows of this lane save about 100 to 130 KB compressed, so the slow line will probably still be above 14 s without the letters and the two rows of others.

### Result (P410, 29 Dec 2026): built and measured, not reviewed
| Robot, processor slowed 4 times, median of 5 (lowest to highest), seconds | before: #962, c528e9ef4 | after: f10bb7fae |
|---|---|---|
| Slow line: sign-in can be used | 14.1 (14.0 to 14.2) | **11.7** (11.4 to 11.7) |
| Slow line: Home stands, still signed in | 26.3 (26.1 to 26.4) | **18.3** (18.0 to 18.4) |
| Slow line: the lesson on Home too (median) | 26.7 | **21.5** |
| 4G: sign-in | 3.4 and 3.2 | 3.1 and 3.2: **no gain beyond noise** (two rounds of 6 each, in turn) |
| 4G: Home stands | 5.1 (4.7 to 5.3) | **4.0** (3.7 to 4.3) |
| 4G: the lesson on Home too (median) | 5.4 | **4.6** |

The aim "Home under 14 s on the slow line, under 3 s on 4G" is NOT met.

What each step brought, slow line, sign-in / Home / lesson:
1. One letters file, set-up in a part of its own, no PDF makers, courses or review rules (P396): 12.2 / 22.4 / 22.8.
2. Other files only once Home stands (`src/start/stands.ts`, at the latest after 8 s), and no rules about names before Home (`memory/days.ts` split from `memory/rules.ts`): 12.4 / 20.3 / 23.6. The lesson came later, so the signal now waits for the lesson.
3. Home's facts asked while the gate asks (`src/v6/today/ahead.ts`): 12.4 / 21.1 / 22.9; with the words for the coach's type asked for at the same time: 12.4 / 19.8 / 23.1.
4. Home's own words only (`src/library/home.ts`, 7 KB for 58), no live channel (`metro.config.js`, web only): 11.7 / 18.3 / 21.5.

State, open points and what was NOT RUN: the text of #965.
