# P331: handover to the next independent reviewer

Written 27 Dec 2026, 06:05 UTC. Reason: my context stood at about 712,000 tokens (measured), over the limit of 400,000 that P314 set. Nothing is half done: no review of an open commit was begun. No code of a builder was changed by me.

## The task
Independent reviewer of the backlog round of Coach Plus V6. P314 (`session_01GSzEdgGytndVUBMNRyfZmc`) is the only orchestrator and the only one who merges. Read the whole difference, run what decides it, answer MERGE or CHANGES NEEDED with severity, file and line, what fails, how to see it. For SQL name the blob. A verdict counts only for the commit named. Say what was NOT RUN. Verdicts go to `testing/v6/`, pushed on `review/bl` (parent `v6/backlog-1`), then one short message to P314 and the builder.
**Limits:** no app code, SQL or builder's test is changed; nothing hosted; no vernacular work; no real child data; nothing that costs money; no force-push, no branch deletion, no scheduled tasks. Do not edit LANES.md, SESSION_STATE.md, 08-BACKLOG.md. If something is refused, say it and do not go around it.
**Read first:** `expected.md` (the bar, with P314's rulings at the end), then the verdicts named below.

## Verdicts given
| Pull request | Commit | Verdict |
|---|---|---|
| #911 (P327) | `36c39cbb8` | YES; merged |
| #912 (P328): Will and May, C5, 13749 | `09e359a29` | MERGE; `ready-to-merge` green. SQL `202612254400` blob `d711f6474a87a9710be2dd4b8271a5bc0993bf19` PASS, `202612254410` blob `6ba0a98d8c88855e3fb2b7f574f4c61b949f6c7b` PASS. Never apply 4400 as `b3e967c1d`, `b8381ed16` or `6f0625d65` |
| #915 (P332): course safety | `a99fcff1d` | MERGE. SQL `202612254430` blob `f047a08ea` PASS. SQL live **before** "Load the newest courses" |
| #914 (P333): guesses counted, 15016 | `3da1f188a` | CHANGES NEEDED: G1 must, G2 should (`914-verdict.md`). 15016 MERGE. 4450 as `b3dad8342` NOT PASS |
| #916 (P333): name in the place of a class | `afceb0f12` | CHANGES NEEDED: H1 must, H2 and H3 should (`916-verdict.md`) |

## To do, in P314's order
1. **#913, `v6/bl-speed`, `d41a1eed7` (P329, 1101).** Not opened by me. Judge by `expected.md` part (c) and ruling 2. P329 reports: no `React.lazy`, no `Suspense` (`src/start/part.ts`, `Later.tsx`); coach 1161 to 416 KB, 34.7 to 15.5 s; `EXPO_NO_METRO_LAZY=1` for the test server; `vercel.json` no longer rewrites missing files under `/_expo/` and `/assets/`. Not checked by me, and worth doubt:
   - Does a test server that is one file again hide faults of the parts? Which test runs the real parts (`production.spec.ts`)?
   - Cut the line before and after the quiet fetching of the parts; try to open daily work. P329 says a screen may be missing in the first moments and says so.
   - `src/v6/outbox/live.ts`: the services that send are fetched at the first send. What becomes of a saved mark when that fetch fails, offline, or after a new version has replaced the part?
   - `src/auth/AuthGate.tsx`: what waits on INSIDE; sign-out while a part loads.
   - `vercel.json`: a missing part answers 404 and is not kept for a year as a script (the cache rule for `/_expo/static/` still covers the path); all security headers, `/admin` and `/c/` unchanged.
   - Is the version change handled with at most one reload by itself, with unsaved words kept?
   - Measured by me before: one file of 3,987,059 bytes, 1,158,408 gzip (production build, V6 on).
2. **#914 at its next head** (it joins `v6/backlog-1` first), `202612254450` blob `b076591c6...` as reported for `43dfc01fe`. Read the difference from `3da1f188a`. Look hard at: `free_page_slug` marks its own address with `set_config(..., local)` and the trigger passes over exactly that text. **Can a signed-in person set that same setting themselves** (any function that calls `set_config` with a name or value from outside, a request header or claim that lands in a setting), or use the mark twice in one request? Is the count kept when publishing fails afterwards? Does an address made after the limit tell nothing, by its form or by its time? Run `guess-by-address.py` (P333 says it stops at 20) and `honest-day.py`.
3. **#916, repair of H1** when P333 names a commit: "Monday 4 pm at Flat 3, Riya home" must not make a class "3 Riya home".
4. **Last: the joined commit** before it goes into `v6/integration`: the whole difference, all SQL blobs as passed, both orders of 4400, 4410, 4430 and 4450, `ready-to-merge` green, no file of `e2e/acceptance` or `.ai-org` changed, `.github` only for C3.

## How to run things here
- Work in a second worktree, not in this folder: `git worktree add <folder> <commit>`, then `cp -al node_modules <folder>/node_modules` (a link is not enough for some browser tests).
- Browser: `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium npx playwright test -c playwright.v6.config.ts <full paths> --reporter=list --trace off`. One run at a time: the port is fixed. Without that variable every test fails in milliseconds.
- PostgreSQL 16 with every SQL file: `testing/v6/p318/pg.sh up <port> [files to leave out]`. `testing/v6/p321/db.py` and `testing/v6/p333/doors.py` name port 55432 and database `qa`: change both in your copy. Courses: a server on port 5532, then `testing/v6/p332/pg.sh new now yes`.
- Will and May: copy `will-may.test.ts.txt` to `tests/`, set `FILES=<sql names>`. C5: `other-answers.py`. Courses: `course-same.py`.

## What I learned
- **Always run a control with invented names.** The class names on the page looked like an open door until ten invented names gave the same answer.
- **Plant faults.** My own list for C5 first missed one of three.
- Look at the test tool as at the code: P332's comparison had run with the old rules; the change to `compare.ts` reached only one of two callers.
- Tests that read many SQL files run into their time limit when four things run at once. Run such a file alone before calling it a fault.
- GitHub cancels the run of a commit when a newer one is pushed: green must stand on the exact commit.

## Open, not blocking, for P314
- C1 of `915-verdict.md`: "who watches" sentences that are odd for a home tutor with one child.
- 13709 stays limited, not closed: up to 20 names a day can be confirmed. The founder should read it so.
- All of this round was tested on PostgreSQL 16 only.
- NOT RUN by me anywhere: real phone, real Safari, screen reader, native app, anything hosted, whole suites in one piece (GitHub ran them).

## Status
Saved and pushed to `review/bl`. Verified: not yet; a fresh session has to read it back.
