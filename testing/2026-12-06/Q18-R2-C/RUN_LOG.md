# Claude QA | Q43 | Parent app (R2) — run log, 6 Dec 2026

- Agent: Claude Code Q43 (round-2 lane RC helper of Q18; originally indexed Q38, reassigned to Q43 by Q18; branch, folder and defect prefix QA-DEF-38xx unchanged).
- Branch `qa/q18-r2-c`; parent `ccr-864109a0-wy4gpp` @ `b1ff547f` (starting SHA); destination: merge into `ccr-864109a0-wy4gpp` by Q18.
- Purpose: execute the 134 NOT RUN rows with r2_lane RC (P0 first) on the pinned target.
- Target: MM/development @ `df501d016bc8cc68154e77939e5735f4c1d037e6`; preview `dpl_EWbeB35HCjg37HooM7o2tdiR3T8n` https://parent-plus-varcel-nfm3tdm5d-appsworld2027.vercel.app ; backend parentplus-dev.
- Started 15:13 UTC.
- Password handling: derived in-process (scripts/lib.mjs) from the machine id and run id; never written to a file or printed.
- Run stopped at the account usage limit (about 16:00 UTC) and resumed 17:37 UTC on Q18's instruction; finished about 18:20 UTC.

## Accounts and data (fictional, run id r2c1)
coach and coach2 (two academies), parentA (Mira Test, Ravi Nair, Asha Retry), parentB (Kabir Test), parentC (Tara Test plus boundary children), parentD (sign-up with spaces). Emails `qa-q38-r2c1-<role>@example.test`.

## Scripts (scripts/, run in this order)
01/01b coach setup, 02 parents, 03 invite/claim/approve (X-016 double click, X-018 forced 503), 04 classes/attendance/feedback/messages, 05* exploration, 06a ids, 06 isolation (79 API attempts + screens), 07/07b parent A attendance, switching, reactions, signals, sign-out, 08 failure and lost-reply journeys, 09 auth failures, 10 coach approvals (X-017, X-019, X-020, X-014), 11/11b/11c messages S-38 and revoke, 12 clock and time zone, 13 concurrency and session end, 14/14e boundaries, 15 final shots and storage probes, 16 fixed-defect regressions. Results: `scripts/build_results.py` writes results.csv and the pack rows.

## Method notes
- Session end was simulated by replacing the app's bearer token with an expired one at the network layer (the server refuses it); stated in each row.
- Lost reply = Playwright `route.fetch()` (server saves) then `route.abort()`.
- Clock rows used Playwright's emulated device clock with device time zone America/New_York; the server clock cannot be moved, so server-side "today" rows are BLOCKED.
- Database rows: read-only SELECTs through the Supabase connector on parentplus-dev, fictional Q43 rows only (`db-check-1.json`).
- Browserless: vitest parent unit 153/153, component 33/33, local e2e parent-identity/connections/workspace 13/13 at code identical to df501d01 (`vitest/`).

## Screens reviewed
Parent Home (attendance, messages, signals, feed, banner), Week, Together, Explore, media permissions sheet, family forms, sign-up/sign-in/recovery; coach Student profile (parent connection, messages, block/report), Today and Students (coach2).

## Console and network
Only expected failures (forced 503/aborts, refused probes 401/403). One real `57014 statement timeout` on get_parent_attendance_sessions (retry fine). Coach profile reads were aborted once under load ("could not load" on several sections). No token, name or note in the console.

## Leftover fictional data (parentplus-dev; kept per founder decision 6 Dec)
Accounts above; academies "Q43 Fictional Academy r2c1" and "Q43 Second Academy r2c1"; batch "Q43 Clay r2c1"; students Mira Test, Kabir Test, Ravi Nair, Tara Test, Asha Retry; two classes on 6 Dec with attendance; two shared feedback notes; messages (including a 1,000-character one); reports PP-8864C09E (parent) and PP-A5C6DC10 (coach); families "Q43 parentA/B/C family" and parentD's account without a family; children Asha Retry, Q, a 100-character name, Zoë O'Neil-D’Souza, आरव शर्मा; reminders, plans, moments and 12 "Q43 many N" to-dos; media choices; reactions and signals; parent B's link disconnected.
