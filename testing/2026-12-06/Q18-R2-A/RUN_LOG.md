# Claude QA | Q38 | Coach login, Today, voice (R2) — run log (lane folder Q18-R2-A, defect prefix QA-DEF-33xx)

- Agent: Claude Code Q38 (round-2 lane RA helper of Q18; briefed as Q33, renumbered Q38 by Q18). Branch `qa/q18-r2-a`, parent `ccr-864109a0-wy4gpp` (Q18 integration), starting SHA `b1ff547f`. Destination: Q18 merges into `ccr-864109a0-wy4gpp`. No PR.
- Target (pinned): MM/development @ `df501d016bc8cc68154e77939e5735f4c1d037e6`, preview READY `dpl_EWbeB35HCjg37HooM7o2tdiR3T8n` https://parent-plus-varcel-nfm3tdm5d-appsworld2027.vercel.app, backend parentplus-dev (fictional data only).
- Browser: headless /usr/bin/google-chrome (--no-sandbox, fake media stream), Playwright; sizes 390x844 and 1280x800 where noted.
- Fictional accounts: `qa-q38-<run>-<role>@example.test`; passwords generated in-process (scripts/lib.mjs genPw), never written or printed. Long-lived browser state (tokens only) kept outside the repo in the scratchpad.

## Browserless (run now; JSON in vitest/)
- Note: vitest ran on the lane checkout (Q18 integration branch b1ff547f). `git diff df501d01 b1ff547f -- src tests supabase` is checked below.
- `git diff df501d01 b1ff547f -- src tests supabase vitest configs`: empty, so the vitest runs are at the target code.
- vitest (run now, JSON in vitest/): unit-db.json 26 files 335/335 passed (needs-you, needs-you-service, wrap-up, today-tiles, student-summary, student-signals-service, fee-plans, my-week, unwell-notice, classes-weekclash-v4, observations, observations-database, reviewed-feedback-database, feedback-journey, class-media, photos, checkins, auth, login-academy-isolation-database, workspace-authorization, diagnostics, coach-plus-name, voice-approve, voice-service, voice-split, voice-notes-database); component.json 16 files 175/175 passed.

## Local Playwright (fixture backend, local web build of the same code; JSON in e2e/)
- local-e2e.json: 10 specs, 63/63 passed in 1.8 min (auth, coach-today-messages, coach-v3-nav, coach-v3-screens, coach-v3-topbar-today, end-of-day-queue, foundation, prototype-visuals, voice-feedback, week-fees-unwell).
- local-acceptance.json: locked specs e2e/acceptance/login-* and coach-needs-you* run read-only (no edit); result in the file (see final section).

## Hosted runs (preview dpl_EWbeB35HCjg37HooM7o2tdiR3T8n, parentplus-dev), 15:14-15:46Z
- The web app keeps the auth session in sessionStorage (per tab), so Playwright storageState alone does not carry it; scripts/lib.mjs saves and restores sessionStorage (tokens only, scratchpad outside the repo).
- setup.mjs: coach sign-up -> workspace in 12-15 s; batch Keys Juniors (fee 1800), 3 students. (Two earlier attempts r2a/r2b left an academy each, see leftovers.)
- today.mjs: Today 390 and 1280, Needs you, bell, nav (5 tabs at y=778), Students, brand search, menu; device time zone Pacific/Kiritimati (UTC+14): Today still shows the academy date; failure injection (observations aborted / 500; all REST aborted -> "Let's reconnect" + Retry recovers).
- fees.mjs: fee plan helper with every TEST_DATA value for Plan amount, Classes this month, Months in the term, Sibling discount (0 write requests); classes added today 16:00 and 23:30 and 7 Dec 10:00; Wrap up card; Unwell (double tap -> one cancel call; forced notice failure then retry); My week cancelled without reload; My week load failure.
- post.mjs / post2.mjs: Post update one child (Ria), forced save failure (text kept, reference), draft, double-tap Save feedback (one call), recorded; Needs you 3 -> 2; "Review and share to Parent" showed no review within 3 s (not retried).
- attend.mjs: S-19 offline attendance save (context offline) -> unsent draft, restored after refresh, one save on tap. Past classes for 4-5 Dec show "No active students are enrolled for this class date" (enrolments start 6 Dec), so S-37 could not be built.
- voice.mjs: 6 s recording with the fake device, draft in ~11 s (fake transcriber), Discard all -> "Discarded. The audio was deleted."; no observation call.
- login.mjs (first attempt; partly invalid: Change password needs the current password, which the script did not fill, so later sign-in steps used a wrong password; only signup, su07, su10, su12, settings, ss02 results are used), login2.mjs (change password offline + retry; other device after a password change and after "Sign out everywhere" -> "Your session ended. Please sign in again."; bad email link while signed in -> no M13), login3.mjs (sign out + Back + reload; backend unreachable on open; sign out while offline).
- Timings: Today first load 12-15 s after sign-up, ~4 s later; class save ~3.5 s; voice draft ~11 s; password change ~1-2 s.
- Console errors: none on normal screens; only "Failed to load resource" lines during injected failures. Failed network: only the injected ones.
- Token renewal could not be forced from the browser (stored session is chunked; editing expiry did not trigger refresh) -> SS-01 left NOT RUN.

## Screens reviewed (REMARKS.csv, 6 categories each)
Today, Today Needs you failure, Fee plan helper, I cannot teach today, My week, Post update, Class attendance (offline), Class photos/videos and consent, Speak feedback, Settings (account).

## Permissions used
Preview UI and the public auth API with the publishable key only (sign-up probes with fictional addresses). No Supabase MCP, no SQL, no product code change.

## Leftover fictional data (parentplus-dev; kept per founder decision 6 Dec)
- Coach accounts (each with its own academy): qa-q38-r2a-coach@example.test ("Fictional Music Room Q38 r2a", batch Keys Juniors, Ria Test only), qa-q38-r2b-coach@example.test ("Fictional Music Room Q38 r2b", batch, 3 students), qa-q38-r2c-coach@example.test ("Fictional Music Room Q38 r2c": batch Keys Juniors fee 1800; students Ria Test, Aarav Test, Kiara Test with guardian emails qa-q38-r2{a,b,c}-g-<name>@example.test; classes 4 Dec 17:00, 5 Dec 17:00, 6 Dec 16:00 (attendance saved, 3 present), 6 Dec 23:30 (cancelled, notice sent), 7 Dec 10:00; 1 observation for Ria (draft rev 1, recorded rev 2); 1 discarded voice note).
- Login probes: qa-q38-l09yqw-login (academy "Fictional Login Academy Q38 l09yqw", 1 device observation draft only), qa-q38-m0een7-login, qa-q38-n0fcig-login, qa-q38-o0h5fr-login (each "Fictional Login Academy Q38 <run>"); API sign-ups without academy: qa-q38-l09yqw-su12, qa-q38-l09yqw-su10, qa-q38-l09yqw-su10b (all @example.test). Passwords were never stored; these accounts cannot be signed into again.
- local-acceptance.json: 127 tests, 126 passed, 1 skipped (SU-12, real-service case by design), 5.3 min. Read-only run; no file under e2e/acceptance changed.

## Result (296 lane RA rows)
PASS 89 · FAIL 4 (fees X-015 QA-DEF-3302; SU-10 QA-DEF-2804 re-seen; SU-12 QA-DEF-3301; SS-10 QA-DEF-3305) · NOT APPLICABLE 6 (unwell note/date fields do not exist) · NOT RUN 197 (round 2 budget, partial legs, or setup not reachable; each with its reason). New defects: QA-DEF-3301..3305 (DEFECTS.md). `npm run check` not run (no code changed; vitest subsets and e2e above ran at the target code); `npm run check:docs` run before each push.
