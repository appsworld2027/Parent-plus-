# Q57 fees lane, round 3 run log

- Target check: https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app returned HTTP 200, title "Coach Plus" (Vercel Preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8, built from MM/development c29fc28f). Coach app at "/", Parent app at "/parent". Backend parentplus-dev (zcgcnycnanqkbdlwojln), fictional data only.
- Start: 7 Dec 2026 11:50 UTC. Last probe about 14:10 UTC. Stopped before the 3.5 h limit (about 15:20 UTC) because the remaining rows are carry rows or need accounts or data the fixture lacks (see below).
- Code identity: the worktree (qa/round-3 checkout) has no difference from c29fc28f in src, supabase and tests (git diff --stat empty), so unit/component runs there describe the target code.

## Accounts created (e-mails only)
- qa-r3-q57-coach@example.test (owner of "Fictional R3 Q57 Studio", academy id afe40642-62c2-473f-8120-e9a9e21acbcf)
- qa-r3-q57-parent@example.test (Parent app, connected to Ria Test)
- Guardian e-mails on student records: qa-r3-q57-g-ria@example.test (and similar per child)
- Fixture: batch "Clay Juniors" (Rs 1,500 a month); students Ria Test, Aarav Test, Kiara Test, Vihaan Test; 4 December invoices (Aarav paid, Ria paid, Kiara paid, Vihaan voided) and 4 January 2027 invoices (unpaid); class sessions (4 cancelled by unwell, 6 scheduled).
- The large academy "Q44 Big Academy" was used read-only (Today, Fees, Needs you load and timing only); nothing was written there.
- Left as is (no cleanup by rule): batch rental end date 2026-12-07; Kiara Test phone restored to +91 90000 57003.

## Counts (from results.csv, 170 rows)
{'BLOCKED': 46, 'PASS': 81, 'NOT RUN': 37, 'FAIL': 5, 'NOT APPLICABLE': 1}

## Method notes
- Driver: a local Playwright (Chrome headless, /usr/bin/google-chrome, 390x844, timezone Asia/Kolkata, locale en-IN) HTTP driver ran one script module per request; scripts are in scripts/, raw outputs in logs/<script>.out, screenshots in screenshots/<test_id>--NN-step.png (files named setup--, dbg-, time-edge-, fee-reminders-ladder- and q57-/q51-setup are shared or auxiliary evidence; rows that rely on them have a copy under the row's own name).
- Fake today without losing the session: page.clock.setFixedTime plus a route on /auth/v1/token that rewrites expires_in/expires_at. The client works out overdue and reminder level from the browser date; the server uses the real date.
- Device time zone: contexts set to America/Los_Angeles (and Pacific/Auckland for year end) to check academy-time behaviour.
- Faults: page.route 500/abort/delay on /rest/v1/**, class_sessions, rpc calls; ctx.setOffline; CDP Fast 3G profile for slow-network timing; window.open stubbed to capture wa.me links.
- Route faults seen: none unexpected. Loading and error states for Needs you and Reports show only after about 6 to 25 s, so waits were lengthened.
- REST security probes (sec1) used bearer tokens sniffed from the app's own requests (never stored). Parent calls use the Q57 parent account; the other-academy owner calls were read-only (refused calls only).
- Unit and component runs: vitest/unit.json (167 of 167 fee, overdue, my-week, unwell, receipt, reminder, monthly-report and report-service tests pass), npm run check (vitest/npm-check.log, exit 0: typecheck clean, 336 unit files / 3,278 passed with 2 expected fail, 153 component files / 982 passed, docs and V4 register checks pass).
- e2e specs (fees, needs-you-fees) could not start: Playwright's bundled browser is not installed here (vitest/e2e-fees.log). Rows that needed them are BLOCKED.

## SQL used (read only, own academy afe40642-...; project zcgcnycnanqkbdlwojln)
1. fee_invoices/fee_payments counts and balances after fee-plan helper use: 4 invoices, balances unchanged (CPW-X-054, FP-06).
2. fee_invoice_balances vs fee_payments mode: balance_paise excludes mode=test (M2-41-SC-048).
3. Jan 2027 invoices and payments after the expired-session probe: 4 invoices, 0 payments (core-fees-X-026).
4. Integrity: 8 invoices, 0 without academy, 0 duplicate enrolment+month, 7 payments, 0 orphan payments; 10 class_sessions (4 cancelled, 6 scheduled), 0 without batch (NYF-X-007, CPW-X-030).
5. fee_reminders count for the academy: 0 (reminder logging is rejected by the server until the real date passes the due date).

## Rows not covered and why
- NOT RUN (37): carry rows (first-time participant, physical phone, real UPI app, reviewer of the diff) and rows left at the end: round 3 budget: not reached by Q57. Rows: coach-plus-week-fees-unwell-X-039, coach-w3-money-SC-003, M2-41-SC-051, academy-reports-Q7-005, academy-reports-Q7-009, coach-plus-week-fees-unwell-UN-11, coach-plus-week-fees-unwell-X-032, coach-plus-week-fees-unwell-X-034, coach-plus-week-fees-unwell-X-035, coach-plus-week-fees-unwell-X-037, coach-plus-week-fees-unwell-X-043, coach-w3-money-SC-027, coach-w4-business-Q7-007, coach-w4-business-Q7-012, coach-w4-business-Q7-014, coach-w4-business-Q7-015, fees-v3-parity-Q7-005, monthly-progress-report-X-010, monthly-progress-report-X-012, monthly-progress-report-X-024, monthly-progress-report-X-027, coach-plus-week-fees-unwell-X-041, coach-plus-week-fees-unwell-X-042, core-fees-X-030, fee-receipts-X-013, fee-reminders-X-017, monthly-progress-report-X-016, monthly-progress-report-X-017, needs-you-fees-overdue-X-011, M2-41-SC-046, coach-plus-week-fees-unwell-X-048, core-fees-X-037, fee-receipts-X-020, fee-reminders-X-024, fees-v3-SC-018, monthly-progress-report-X-023, needs-you-fees-overdue-X-018.
- BLOCKED (46): need an assigned coach or second academy account (none exists), pre-release or large invoice data (large academy has no invoices), classes packs and terms (not built, src/workshops/PacksTermsCamps.tsx:41), unwell note/date fields (not in the build), reminder logging (server refuses before 11 Dec 2026), the e2e browser, or a real phone share sheet. Each row names its blocker and unblock step.
- NOT APPLICABLE (1): CPW-CP11.1-H, superseded by in-app-only notices (AGENTS.md line 31, A8).

## Defects and known ids
- New: QA-DEF-5701 to 5708 (DEFECTS.csv).
- Existing ids seen: QA-DEF-2001 (UPI link plain text), QA-DEF-504 (axe label-content-name-mismatch), QA-DEF-4001 (guardian phone accepts any text), QA-DEF-2103 (parent class times in UTC), QA-DEF-3506 (raw UTC time on voided invoice), QA-DEF-3508 (reminder has no preview).

## Limits
- Headless Chrome only: no Safari, Firefox, physical phone, real screen reader, real WhatsApp, push or UPI app.
- Reminder logging and the 7-day to 8-day ladder were checked on the client date; the server-side log could not be written before 11 Dec 2026.
- An early run of the 18 Jan 00:01 reminder button once gave no link; a repeat gave the level 2 text, so it is treated as a timing flake.
- No Parent-app push, no staff role, no second academy.
