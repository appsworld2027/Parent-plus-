# P434: five rows of Record, walked like a coach (29 Dec 2026)

App: `pilot/development` de4efbafc, development build in Chromium, 390 wide unless said, pretend microphone and camera, stand-in server, fictional data. Robot-tested only.
**NOT RUN: a real phone, Safari, a coach, the real database and AI service.**

| Row | Result | Proof |
|---|---|---|
| V6-SHT-10 write it instead | PASS | `write.walk.ts` 10 of 10; `../evidence/p434-write-beside-v66.webp` (left V6.6, then the app) |
| V6-ACT-97 Record, Moment, Quick note | PASS | `ways.walk.ts`, first three; `../evidence/p434-record-opens.webp` |
| V6-R-75 Record in the middle | **FAIL at 200 percent text**, PASS at normal size | `bar.walk.ts`, `bar-opens-large.walk.ts`; `../evidence/p434-bar-large.webp` |
| V6.6-CHG-33 Record anything | PASS | `ways.walk.ts`; `../evidence/p434-record-ways.webp` |
| V6-ACT-213 memory of an activity, from Home | PASS | `memory.walk.ts` 5 of 5; `../evidence/p434-actm-from-home.webp` |

The existing browser tests of these rows (record-*, actm, chist, today, check-step) ran on the same code: 239 of 239 passed.

## What was tried
- **Write:** compared with V6.6 for four subjects, no difference found by the comparison. By eye there is one: the button that cannot save yet says "Add a few words first", V6.6 says "Add a few words, or keep the original". The comparison does not read words fainter than half. The app's words are right here, since a note has no original, and `check-step.spec.ts` already expects them. Also: reached from the first page, from the microphone page and after a refused microphone; empty, double tap on Save (one save), Back (asks), page closed (offered again), no connection (waits, sent once), 200 percent at 390 and 320.
- **Record, Moment, Quick note:** each knows the running class, and a saved note carries it. With Record set to start with audio, Moment still opens the camera and Quick note writing. Double taps, refused camera, Try again, Back, and an unfinished note in the way.
- **Record anything:** audio, video, photo, file and words, each from Capture to Keep with a double tap on Save: one save, no picture or sound in what is sent, microphone and camera off. Start this way next time for video and photo, also after a reload (audio: `record-ways.spec.ts`). Page closed while recording, Back while recording, offline from start to Save, 200 percent text.
- **Memory of an activity:** "Last time" on Home, a tap opens two remembered classes, a new moment there carries class and activity, Back is Home; double tap, nothing yet, 200 percent. With no connection and nothing readable it shows the error with Try again, never "No moments yet".

## The gap: QA-DEF-15030 is not fully repaired
- **What a coach sees:** with the phone's text at 200 percent, Record stands 49 points right of the middle at 390 wide and 113 at 320, on some inner screens (seen on roadmap, observe and glance; others in the first round). It stays so (looked at after 2.5 seconds). The four tabs, a student opened by a tap, and Menu were right. Nothing is covered and Record still works.
- **How the failing screens were reached:** through the app's own navigation called by the test, one inner screen after another. Reaching them by taps alone was not tried.
- **File:** `src/ui/v6/bars.tsx`, `BottomBar`.
- **Cause, likely, from reading and not proved:** the bar folds only after a layout message. Wrapped and folded are both 175 high, so when the words' height is measured after folding, the bar's height does not change, no new message comes, and `seen.current.tall` stays true. `decide` then never folds again.
- **Size:** small, one component. Severity as before, S4.
- **Failing test:** `bar-opens-large.walk.ts` (2 of 2 fail).
- **Why the earlier retest passed:** `record-bar.spec.ts` enlarges words after the screen is open and writes the size on each word. The tabs are drawn anew when the bar folds and are small again. Its last test uses a style rule but only on Home.

## Not covered
- The nine screens of the coach's own page (`page`, `kit`, `card`, `qr`, `wa`, `brochure`, `creative`, `share`, `pubshare`) and the four of the parent lane: NOT RUN here. My stand-in data does not fit them, and three showed the app's "Let's reopen this screen" with it; whether real incomplete data could do the same was not looked at.
- `bar.walk.ts` as committed therefore fails in its part 3 (those screens) and at 200 percent (the gap).

## Run again
Start the web app with the settings of `playwright.v6.config.ts`, then `BASE=<address> OUT=<folder> npx playwright test -c testing/v6/p434/playwright.config.mts`.
