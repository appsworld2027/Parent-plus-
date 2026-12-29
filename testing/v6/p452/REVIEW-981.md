MERGE at 2da152c5e650977ee2f392975f529234d172214d

# Review of PR #981: the class-safety test over midnight in India

Independent review, 29 Dec 2026. Nothing blocking. The diff is two lines in `e2e/class-safety.spec.ts`; no app code.

**As strict as before: yes.** Same steps, same expectations, same limits; nothing skipped. The browser clock starts at the real time, or at 00:10 India time when the run starts between 23:45 and 00:05, and then runs on. Timers are not frozen. Between 00:05 and 23:45 the start time is the same as before.

| Run on 2da152c5e | Result |
|---|---|
| The spec, clock of now | PASS, 3 of 3 |
| The spec, start at 23:59:59 India time | PASS, 3 of 3 |
| The spec, start at 00:00:01 India time | PASS, 3 of 3 |
| Control: the same spec with an unprotected clock, start at 23:59:59 | 3 of 3 FAIL, waiting for "Attendance for Fictional Clay Class", the error of run 52580297836 |
| Control: the same, start at 23:59:57 | 3 of 3 FAIL, same error |
| Own check of the app: Schedule open at 23:58, clock moved to 00:01 | PASS |

**It hides no app fault.** In the last check the open Schedule kept the class with its true date. Opened again after midnight, Schedule shows the new day, and the class of the day before stands under "Missing attendance" with its date. It opened from there and showed the child's safety note. The test failed only because it looked for the class under "today".

**GitHub, this head:** fast tests, earlier screens (SC-01 to SC-03 among them), app builds and foundation are green. No part has failed. `v6-screens`: 10 of 13 green, parts 5, 10 and 13 still running at 20:30 UTC, so `ready-to-merge` is still to come. Wait for it.

**For later, not blocking:** no permanent test covers "a class can still be marked, with its safety note, after midnight"; it was only checked by hand here. Other specs with this fixture and no fixed clock can fail in the same minutes, as the pull request says.

NOT RUN: Safari, a real phone, the other browser specs (GitHub runs them).
