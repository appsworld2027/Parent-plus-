# Q19 lane A run log (Coach V1-V4), 6 Dec 2026

- Session: Claude QA | Q19 | Coach V1-V4, helper of Q18. Reports to Q18 only.
- Branch: `qa/q18-lane-a`; immediate parent `ccr-864109a0-wy4gpp` @ `3b24000a9ac1746e8b87b5c2f7bba8006eddec95` (starting SHA); destination: PR into the parent (Q18 integration branch), which PRs into MM/development.
- Purpose: execute lane A rows (1,081 rows of testing/test-pack/scenarios.csv per testing/archive/2026-12-06/Q18-orchestrator/LANE_ROWS.csv) hands-on, both layers.
- Target product commit `605aba0f8dd605a63aef99edbc566c8ca751b9f1`; preview dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app ; backend parentplus-dev. Production never touched.
- Browser: Playwright headless, /usr/bin/google-chrome --no-sandbox, 390x844 and 1280x800. Scripts: `scripts/` (write journeys, real backend, no fixture transport).

## Timeline
- 03:34 UTC clone + branch. 03:35 vitest unit+component started (JSON in this folder).
- 03:36 preview sign-in loads in 1.1 s; only console item: GoTrue "lock option deprecated" warning.
- 03:38 S-01 validations + real sign-up `qa-q19-a1-coach@example.test` (scripts/q19-signup.mjs). One POST /auth/v1/signup for a double-click.
- 03:41 workspace "Q19 Fictional Studio a1" created (scripts/q19-workspace.mjs), Today loads.
- 03:43 vitest at this commit: unit 2,956/2,956 passed (750 files), component 790/790 (273 files); JSON in this folder. QA branch code (src, tests, supabase, package.json) is identical to 605aba0f.
- 03:44-04:05 attendance S-17 + correction, voice (fake microphone), cancel S-33 (c1), rain cancel S-34 (b1), announcement S-39 (b1), schedule tour.
- 04:06 **Scope change from Q18**: lane now A1 (394 rows, LANE_ROWS @ f413e615, merged into this branch). Moved-area rows already done are kept in results.csv only (lane column marks them), not written to the pack.
- 04:06-04:50 A1 deep pass: S-46 / QA-DEF-501, sign-in negatives, recovery, session reload / tabs / SS-11 at 390 and 1280, sign-out warning, M19, change password, academy isolation direct reads, Today / Needs you / My week own slot, offline sign-in/sign-up/reopen, production SS-12 read-only.
- 04:45-04:55 parentplus-dev auth slowed (sign-up 11 s, sign-in "Please wait…" over 12 s, one workspace load failure PP-640990-1) while other lanes ran; recorded as environment, not product.
- 04:55 results compiled (scripts/compile_results.py), REMARKS.csv, DEFECTS.md, pinned spec e2e/qa-hosted/q19-login.spec.ts run on the preview: 6/6 as expected (L03, L04 are test.fail pins for QA-DEF-1907/1908).

## Decisions (one line each)
- Browserless PASS rule: A1 rows whose prior evidence names tests/*.test.ts(x) files and whose type is not browser/e2e/preview/manual PASS on this run's vitest JSON (all files passed); browser rows need a hosted screenshot.
- DEBT-21 (founder, 5 Dec): rows that require e-mail confirmation, resend or check-your-email are NOT APPLICABLE before launch.
- Recovery link rows BLOCKED: parentplus-dev refuses to send to example.test (400 email_address_invalid) and no QA mailbox exists; minting links needs the QA service key (GitHub secret only).
- Session token removal client-side is not a valid SS-04 (server revoke) simulation: SS-04 left NOT RUN.
- Read-only Supabase SQL (connector) used only to verify stored state (cancel reason, notice state, voice notes, row counts) for fictional Q19 academies.

## Screens reviewed (Layer 2, 6 categories each in REMARKS.csv)
Sign-in, Sign-up, Forgot password, Workspace setup, Today (390x844 and 1280x800), Needs you, My week own slot, Settings and account (Change password, Sign out of all devices), Sign-out warning, Offline reopen, and before the scope change Class attendance, Speak feedback review, Announce / Schedule cancel. Also visited: Students, Fees, Post, Menu, Schedule (tour JSON).

## Timings (real backend)
Sign-in screen 1.1 s; sign-in to Today 3.5-4.9 s; sign-up 2.3-11 s; workspace create 1.5-2.8 s; quick start 5 s; attendance full save about 1 s RPC; voice draft about 10 s after Stop; reload to Today about 8 s; tab switch under 1 s.

## Console / network
Only console item on healthy runs: GoTrue warning "lock option is deprecated". Expected 400s on wrong-credential sign-in, 409 on duplicate announcement (QA-DEF-1906), 400 on recovery for example.test (QA-DEF-1909), 422 on existing sign-up (QA-DEF-1909), 400 on POST coach_private_lessons with date 2026-02-30 (QA-DEF-1910). No page errors anywhere.

## Permission notes
Used: preview (read/write through the app as fictional coaches), parentplus-dev auth through the app, Supabase connector read-only SQL on Q19 rows, production sign-in page read-only (one load, no sign-in). Not used: service key, Vercel writes, workflows. Passwords for the run were kept outside the repo; the first commit (6bc1f65f) contained the initial run password for the fictional accounts, which was then rotated for a1, b1 and c1 through Change password (d2 has no workspace, so it keeps it; fictional, empty account).

## Leftover fictional data (parentplus-dev)
| Account | Academy | Data |
|---|---|---|
| qa-q19-a1-coach@example.test | Q19 Fictional Studio a1 (1f72f62a-429a-437e-9787-c41d5497755e) | batch/class Q19 Clay Class (cac53186-…), children Aarav/Kiara/Ria Test, attendance + 1 correction, 1 approved observation for Ria Test (held, no parent), 2 drafted voice drafts, 2 voice notes "uploaded" with audio (24 h purge), 1 reminder |
| qa-q19-b1-coach@example.test | Q19 Fictional Studio b1 | Q19 Rain Class (cancelled then restored), Vihaan/Mira Test, 2 announcements, 1 cancel notice |
| qa-q19-c1-coach@example.test | Q19 Fictional Studio c1 | Q19 Evening Class cancelled "Coach unavailable", 4 own My week slots (7-8 Dec) |
| qa-q19-d2-coach@example.test | none (sign-up only) | auth user only |
| (none) | - | qa-q19-d1 sign-up never completed; probe addresses qa-q19-nobody-*/qa-q19-pin-*/qa-q19-long-*/qa-q19-off-* were refused, no accounts |
The app offers only "Request account closure" (records a request, deletes nothing); deletion needs the QA service key via qa-hosted-write-journeys.yml.
