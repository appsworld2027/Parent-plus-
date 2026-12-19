# Q39 run log (round 2, lane RA2) - Coach classes and attendance

- Agent: Claude QA | Q39 (renamed from Q34 by Q18; branch, folder and QA-DEF-34xx prefix unchanged) | Coach classes and attendance (R2), helper of Q18
- Branch: qa/q18-r2-a2; parent ccr-864109a0-wy4gpp (Q18 integration); starting SHA b1ff547f
- Purpose: execute the 229 RA2 rows of testing/archive/2026-12-06/Q18-orchestrator/R2_LANE_ROWS.csv (P0 first)
- Target: MM/development @ df501d016bc8cc68154e77939e5735f4c1d037e6; preview dpl_EWbeB35HCjg37HooM7o2tdiR3T8n https://parent-plus-varcel-nfm3tdm5d-appsworld2027.vercel.app ; backend parentplus-dev (fictional data only)

## Progress
- Started; folder created (liveness push).
- 15:14-15:20 UTC: fixture e2e (40 tests in 9 lane specs) on a private port 18134 (scripts/playwright.q39.config.ts; port 18081 was taken by another lane): run 1 39/40 (EX-E2E-01 timeout under load), run 2 40/40 with screenshots (vitest/e2e-fixture-shots.json, screenshots/e2e--*.png).
- Vitest at the same tree (product code identical to df501d01; only e2e/qa-hosted specs differ): unit+db 33 files 278/278 (vitest/vitest-unit-db.json), component 13 files 75/75 (vitest/vitest-component.json).
- Hosted runs through scripts/driver.mjs: one Node process holds an in-memory generated password (never written or printed) and runs job modules (scripts/jobs/*.mjs); outputs copied to scripts/out/*.out. Persistent browser profiles do not keep the session, so each driver restart needs a new account.
- Accounts: r2a and r2b lost during script fixes (password gone with the process); r2c killed after a hung job; r2d used for jobs j01-j06 (15:23-15:47). At 15:47 the driver hung in j03d (lost-response cancel left "Cancelling…"), then the session stopped on the account usage limit (resumed 17:37 UTC); the r2d driver was gone, so its password is lost.
- Script issues (not product): attendance open waited on "Not marked" text (fixed), Jump-to-date toggled the open panel closed (fixed in lib.mjs?v=2).
- 17:37 UTC: resumed after the usage-limit stop; first push of results (229 rows written; pending rows NOT RUN "round 2 budget").
- 17:40-18:40 UTC: account r2e (new driver) ran j10-j15: reminders/cancel, venue/post/misc, lost-response correction, two-device correction, history and holiday load failures. Pushed f5f2b65c (QA-DEF-3408).
- Stopped at the round 2 budget: P0 55 rows (38 PASS, 7 FAIL, 1 NA, 9 NOT RUN with a specific reason each), P1 161 rows (43 PASS, 12 FAIL, 1 NA, 105 NOT RUN "round 2 budget"), P2 13 NOT RUN "round 2 budget". Totals: PASS 81, FAIL 19, NOT APPLICABLE 2, NOT RUN 127.
- Two-device correction (X-029, X-013, SC-011): left NOT RUN (inconclusive); stored truth had one correction (no overwrite) but device 2's message was not observed within the window.
- Screens reviewed (REMARKS.csv, 7 screens x 6 categories): Classes list/day, class form, attendance sheet, attendance correction and history, cancel class, holidays, announcements/reminders.

## Leftover fictional data (parentplus-dev; nothing deleted, founder decision 6 Dec)
- Accounts qa-q34-r2a/r2b/r2c/r2d/r2e-coach@example.test (passwords generated in-process, never stored; not recoverable).
- Per account: academy QA-q34-<run>-Academy, batch "Clay Q39", children Aarav Test, Kiara Test, Ria Test (no guardians connected).
- Classes on 2026-12-06 10:00/12:00/14:00, 2026-12-13, 12-19, 12-20, 12-27 00:00, 12-29 16:30, 12-30 23:59, 12-31 18:00, 2000-01-01, 2028-02-29, 2100-12-31 16:30; attendance marks and corrections with fictional reasons; cancellations and a holiday on 27 Dec; class announcements and reminders; one venue edit attempt.

## Checks
- 18:45 UTC at f5f2b65c: npm run check PASS (typecheck, unit, component, check:docs, check:v4-register all completed; chained with &&); npm run check:docs 573 files, 809 links, 0 problems.
