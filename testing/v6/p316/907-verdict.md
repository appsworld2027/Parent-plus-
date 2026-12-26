# P316: verdict for the whole of V6.5, #907

Reviewed 26 Dec 2026: `v6/v65-build` = **`3e3057af8a74f61ab43112485d4819d6f4578661`**. A verdict counts only for this commit. Fictional data only; nothing hosted was touched.

## May #907 go into `v6/integration`? **YES**, once GitHub is green on this commit and P326 has passed it
No open point of mine blocks. A further code commit needs a further look. When this was written GitHub had finished ten of its twelve checks, all green; `v6-screens` 2 and 3 were still running.

## New since `a001dd2f1`
| What | Verdict |
|---|---|
| P325 `7a82e74b2`: **C1 closed**. The link is copied, the tab and the share sheet open, in the tap itself; the page is read meanwhile and a closed one is said. The Instagram story is made as the screen opens | MERGE |
| P325 `301873b4f`: the enquiry card keeps its place when the page starts to scroll | MERGE |
| P319 `376732f55`: **D1 closed**. On short phones the sport notice stands first and is seen as the screen opens, at ten sizes | MERGE |
| P317 `6bca1a799`, `5d5dcae29`, `88eda63d5`, `89c5de405`: logo inside the margins, no blue haze above the bar | MERGE |
| P318 `e7d44ac39`: the report names errors that no test caught; the voice handler stops its time limit with the answer | MERGE. The handler is **not deployed**; the hosted one works as before |

- My own Safari test on `fc9aa201a`: "copy in the tap", "Link copied", on both screens. The files it tests are the same in `3e3057af8`.
- The story made ahead: kept for five minutes at most and made again when what it shows changes. It is made only when the avatar is on the screen; if it is not ready the slower way of before is taken. A child added on another phone within those five minutes is not yet looked for in the picture (S4).
- No file of `e2e/acceptance`, `.github` or `.ai-org` changed since `81b3ed15e`.

## Ran on `3e3057af8`
- Type check: no error. Unit: 11,487 pass, 2 expected failures. Component: 3,131 pass.
- Browser: 531 tests, 507 pass in the first run. The other 24, all of `more-student.spec.ts`, failed because my folder had only a link to `node_modules`, which that file's helper cannot follow; with a real one all 24 pass.
- On `fc9aa201a`, 541 tests: 540 pass, 1 fails, `schedule.spec.ts:14`, drawing. Together 912 different browser tests.

## The unsteady test (S4)
`schedule.spec.ts:14`, drawing, "V6 is 390 by 816, the app 390 by 822", failed in two of my three long runs (`a001dd2f1`, `fc9aa201a`), passed in the third (`3e3057af8`) and in every short one. The pictures show the same screen, at most one point apart: only the hidden length below differs. A coach sees nothing. If GitHub goes red on it, it is this. P317's `89c5de405` cured the same kind of thing in `classesFixture.ts`; `week-support.ts`, which this file uses, has no such step.

## Still open, known, not blocking
- S3: some everyday wordings still pass the course check ("Tell no one", "Push through the pain"). The admin who reads a course is the real guard.
- The founder's "Keep link working": SQL 4120 and the app's part come after #907.
- S4: in Safari the QR code, card, poster and brochure are saved rather than offered in the share sheet, as before, because they are made after the tap. The message says so truthfully.

## NOT RUN by me
Real Safari, a real phone, the hosted app and database, `npm run check` as one command, the browser files not named in this folder's verdicts (GitHub runs them all).
