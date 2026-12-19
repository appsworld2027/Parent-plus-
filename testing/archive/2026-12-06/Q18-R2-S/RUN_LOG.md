# Q18 round 2 lane RS run log (Security and role isolation, R2)

- Session: `Claude QA | Q45 | Security and role isolation (R2)` (briefed as Q40; reindexed Q45 by Q18), helper of Q18. Branch `qa/q18-r2-s`.
- Parent branch `ccr-864109a0-wy4gpp` @ b1ff547f (starting SHA). Destination: merge into the parent (Q18 integration).
- Purpose: execute r2_lane == RS rows (154) of `testing/archive/2026-12-06/Q18-orchestrator/R2_LANE_ROWS.csv`, P0 first.
- Target commit df501d016bc8cc68154e77939e5735f4c1d037e6, preview dpl_EWbeB35HCjg37HooM7o2tdiR3T8n https://parent-plus-varcel-nfm3tdm5d-appsworld2027.vercel.app, backend parentplus-dev `zcgcnycnanqkbdlwojln`.
- Started 2026-12-06 15:13 UTC.

## Progress
- 15:20 preview HTTP 200; clone and folder set up.
- 15:25-16:45 run 1 (run id 1525): owner X signed up in the UI (`qa-q40-1525-ownerx`), onboarding with probe academy name; quick-start class with probe child names; probes typed into profile, My Class Page, attendance correction, class close, edit class, add student, safety note/card, family message, child card, fee plan helper, payment details, new fee, invoices, manual payment, My Week, follow-up, cancel reason, announcement; login probes. Parent `qa-q40-1525-parentp` signed up in the UI and linked to Ria Test (invite, claim and approve via the app's public client, same RPCs the screens call).
- 16:45-17:30 paused: account usage limit (Q18 resume at 17:30). The sandbox restarted during the pause; run passwords are derived in-process from the machine boot id (never written), so the 1525 accounts could no longer sign in.
- 17:45-18:05 run 2 (run id 1745): new owner `qa-q40-1745-ownerx` (UI sign-up and onboarding, quick start Chess Basics with Ria Test and Aarav Test) and parent `qa-q40-1745-parentp` (UI sign-up and family; link via public client). Sent in the app: child card, family message with probes, batch announcement with probes, class reminder, cancel notice with probe reason; recorded a receipt. Parent screens read in full.
- 17:55 vitest (browserless rows) at this branch: src/ and tests/ are identical to df501d01 (`git diff --stat df501d01 HEAD -- src tests` empty). 13 unit files 139/139 passed (vitest/r2-rs-vitest.json); 3 component files 37/37 passed (vitest/r2-rs-component.json).
- 18:05 owner update/delete of an issued invoice through the public client: "permission denied for table fee_invoices" (evidence/card2.json).

## Screens reviewed (REMARKS.csv, 6 categories each, 16 screens)
Onboarding; Today quick start; Class attendance and correction; One-minute class close; Edit class; Cancel class; Schedule remind; Add a student; Student detail (safety, messages, child card); Profile and verification; My Class Page; Fee plan and helper; Invoice and manual payment; Messages and announcements; Parent Home; Sign in / Sign up.

## XSS method
Each screen check records: dialogs (Playwright dialog handler), `window.__q45` flag set by every probe, count of injected `img[src=x]` and probe `<script>` elements, console errors and failed requests (evidence/*.json, key `flag/injectedImg/injectedScript/dialogs`). All were null/0 on every visited coach and parent screen.

## Timings, console, network
Sign-in to workspace about 6 s (headless, cloud sandbox). Console errors only for intended refusals: 400 on wrong sign-ins, 409 on the duplicate reminder (QA-DEF-4002). After about ten auth calls in a few minutes the token endpoint answered with a CORS-blocked response and the UI showed "This request could not finish" (see DEFECTS re-check of 2801/2802).

## Permission notes
- Parent-coach links were made through the app's public client (issue_parent_link_invite, claim_parent_link, review_parent_connection_request): the same calls the screens make; reason: speed. Everything else was typed in the UI.
- No load test (coach-plus-trial-waitlist-X-035 left NOT RUN). No destructive tests outside our own data.

## Result counts (154 rows)
PASS 68 (P0 46, P1 22), FAIL 2 (P1), BLOCKED 8 (P0), NOT RUN 76 (P0 36, P1 40; "round 2 budget" except X-035 load test and three partials with stated reasons). Defects QA-DEF-4001 S4, 4002 S3, 4003 S4, 4004 S3. No S1.

## Leftover fictional data (kept per founder decision 6 Dec; no cleanup)
- Auth users: qa-q40-1525-ownerx, qa-q40-1525-parentp, qa-q40-1525-pwprobe0 (created by the sign-up password probe), qa-q40-1745-ownerx, qa-q40-1745-parentp (all @example.test).
- Academy "QA45 X <img …> '); DROP TABLE students;--" `fde9223e-ec38-45df-8aa6-4933bfe0f9ab`: batch "QS <img …> =1+1"; students Ria Test, <script>…, Robert'); DROP…, <img …>, =1+1, Mira <img …> Test; classes 6 Dec 22:00 (attendance + one correction), 6 Dec 23:15 (cancelled by "I cannot teach today", notice not sent), 8 Dec 17:00 (cancelled, notice sent); 6 invoices 2027-01; payment details q45x@okfakebank with probe payee; fee plan 1500; profile with probe bio; My Week slot, follow-up, safety note/card, family message, approved child card, private class notes.
- Academy "QA45 Academy X2" (run 1745): batch Chess Basics; students Ria Test, Aarav Test; classes 6 Dec 21:00 (attendance), 7 Dec 17:00 (reminder sent), 9 Dec 17:00 (cancelled, notice sent); announcement; child card sent; invoices Dec; receipt ₹1,500 for Ria; payment details q45x2@okfakebank; safety note.
- Families: 1525 parent family "P Test family" (child Ria Test, linked), 1745 parent family "P2 Test family" (child Ria Test, linked).
