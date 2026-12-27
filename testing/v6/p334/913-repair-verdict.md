# P334: verdict on the repair of K1 (#913), joined in `v6/backlog-1`

27 Dec 2026. Commit judged: `9d3492917`, only the repair (`b145938bc`, `5bf4473ab`) and the visitor's limit of 600 KB. The head has since moved to `aa61c5748`; it differs by one line in `testing/v6/student.spec.ts`, so this verdict holds there too. The other joined pull requests are not judged here.

## MERGE, once `ready-to-merge` is green on the exact commit

| | Before | Now, my tests on a split export of `9d3492917` |
|---|---|---|
| K1 Try again after a hang (S5 Menu, S6 the way in) | No request, same card | A new request; the Menu stood 64 ms after the tap |
| K1 the parts behind a hung one (S11) | Never asked for | Asked for after 20 s |
| Nobody taps, one request hung (S14, running clock) | Never healed | All parts here after 140 s |
| Two hung parts, one tap each (S15) | not tried | Both open, no page error |
| K2 "stay" at the browser's question (S10) | Loading for ever | The card stays |
| K3 a kept 404 (S3) | Never asked afresh without a tap | Asked afresh by itself |
| K5 times to Today | Missing | Written in ARCHITECTURE.md |

Also green: S1, S2, S2b, S4, S7, S8, S12; 47 existing browser tests (offline, offline work, invitation, reconnect, sign-out) on the split export; 29 unit and component tests of the parts. `vercel.json`, `app.json` and the lock file did not change with the repair.
Sizes: coach 417, parent 411, visitor 582 KB. The limit of 600 for a visitor is right: still half of the 1,163 before.

**K6, low, not blocking.** On a line that is slow but works, a tap on Try again starts the file over. A file that needs 45 s, tapped at 30 s, opened after 86 s instead of about 45 (S13). It does open, and without a tap it opens by itself when it arrives. K4 (no Sign out while the Menu's part cannot come) stays as it was.

A trap for later tests: `open()` in `classesFixture.ts` stops the page's clock, so waiting measured with `Date.now()` stands still. S14 first "healed" after 35 s for that reason; `page.clock.setSystemTime` makes it run.

NOT RUN by me: GitHub's run of this commit was cancelled by the newer push, and the run on `aa61c5748` was still going when this was written; complete suites; real phone, Safari, anything hosted.
