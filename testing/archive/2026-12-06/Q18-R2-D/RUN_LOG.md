# Q44 lane R2-D run log (6 Dec 2026): accessibility, parity, performance (round 2)

- Session: `Claude QA | Q44 | Accessibility, parity, performance (R2)` (launched as Q39; reindexed Q44 by Q18), helper of Q18. Reports to Q18 only.
- Branch `qa/q18-r2-d`; parent `ccr-864109a0-wy4gpp`; starting SHA `b1ff547fb90e508889a0610a1a7eb3d5d5935b4d`; purpose: execute the 265 NOT RUN rows with r2_lane RD (testing/archive/2026-12-06/Q18-orchestrator/R2_LANE_ROWS.csv); destination `ccr-864109a0-wy4gpp` (Q18 merges).
- Target (pinned): MM/development `df501d016bc8cc68154e77939e5735f4c1d037e6`, preview READY `dpl_EWbeB35HCjg37HooM7o2tdiR3T8n` https://parent-plus-varcel-nfm3tdm5d-appsworld2027.vercel.app, backend parentplus-dev (fictional data only). Production not touched.
- Browser: Playwright (repo node_modules) driving `/usr/bin/google-chrome --no-sandbox` headless; axe-core from node_modules. Only Chromium exists (no WebKit/Firefox, no real phone, no screen reader).
- Accounts: created by sign-up on the preview, `qa-q39-r2a-<role>@example.test`; password derived in-process (scripts/lib.mjs), never written or printed.

## Progress
- Coach `qa-q39-r2a-coach@example.test` signed up, workspace "Q44 Test Academy" (owner "Meera Q44 Test"), Quick start class "Q44 Maths Evening" 19:30 with Ria/Aarav/Kabir/Anaya Test.
- Second coach `qa-q39-r2a-big@example.test` (owner "Leela Q44 Big", academy "Q44 Big Academy", id 797822b4-…) signed up and onboarded in the UI; **SQL fixture** on parentplus-dev (reason: no UI route to create 500 children, 20 batches and 12 months of history within the round; recorded here and on each row): 20 batches "Q44 Big Batch 01-20", 500 students "Fictional Child 001-500 Test", 500 enrolments (25 per batch), 1,040 completed weekly classes (Dec 2025-Nov 2026) + 4 scheduled today, 26,000 attendance marks. No observations, invoices or parents in that academy.
- Third coach `qa-q39-r2a-onb@example.test` signed up and left at onboarding (for the onboarding screen audit).
- Parent `qa-q39-r2a-parent@example.test` ("Priya Q44 Test", family "Q44 Test Family", child "Ria Test") connected by invitation to Ria Test of Q44 Test Academy; coach approved (mouse, setup only).
- Data made by keyboard flows on Q44 Test Academy: attendance saved and corrected (Ria absent, reason "Q44 marked wrong"), announcement "Q44 keyboard announcement: bring clay aprons", safety note for Ria, December report sent in app for Aarav, Anaya leaves the batch after 2026-12-31, Kabir archived, extra class 2026-12-20 18:00 added, profile and listing touched.

## Method (scripts/)
- `audit.mjs <acct> <targets>`: per screen axe-core (all rules), unnamed controls, live regions, 7 sizes (320x568, 390x844, 768x1024, 1440x900, 568x320, 844x390, 1024x768: page overflow, controls outside viewport, tab overlap), desktop 200% (640x400 CSS px) + axe colour-contrast. Data: data/audit-*.json; screenshots Q44-A11Y-*, Q44-SIZE-*, Q44-ZOOM200-*.
- `z195.mjs`: phone 200% (195x422 CSS px, DPR 2) truncation check (QA-DEF-2209). Data: data/z195-*.json.
- `kbd.mjs <acct> <flows>`: keyboard-only flows (Tab until the named control is focused, records presses and focus ring, Enter/Space/typing, expected text, live regions, focus after each key). Data: data/kbd-*.json; screenshots Q44-KBD-*.
- `perf.mjs normal|fast3g`: big-data account, sign-in → Today, tabs, attendance save, 17 menu screens; Fast 3G = 1.6 Mbps / 750 kbps / 150 ms (CDP). Data: data/perf-big-*.json. Extra timings by `ex2.mjs` (Students 3,033 ms with 500 rows, search 2.2 s; Fees 472 ms; Today 5,914 / 4,285 ms; Schedule 1,750 ms).
- `gen_results.py` writes results.csv and updates only the 265 RD rows of testing/test-pack/scenarios.csv in place (3695 rows before and after, 265 changed, all RD); per-row evidence copied to screenshots/<test_id>--<step>.png. `remarks.py` writes REMARKS.csv (31 screens x 6 categories).
- Decisions (one line each): screen-reader rows PASS only when axe has 0 serious/critical, 0 unnamed controls and messages sit in role=status/alert live regions (no physical screen reader; stated on each row), FAIL when axe finds serious/critical; keyboard rows FAIL when the flow completes but focus drops to the page root after an in-place save (QA-DEF-2210), PASS when the flow completes with visible focus and no focus loss, NOT RUN when my script did not locate a control (not judged as a product fault); size rows PASS only for features whose UI is visible on the audited screen, otherwise NOT RUN; 200% rows FAIL on QA-DEF-2209 (phone 200%), with desktop 200% clean noted; 500-student rows PASS when the host screen loads with correct counts (no time bar in the expected result), NOT RUN for parent-side and observation-based rows (not seeded); Q7 large-data rows FAIL for Today-hosted features (>3 s, QA-DEF-2904), PASS only where both screen (<3 s) and an action (<2 s) were timed, otherwise NOT RUN.

## Screens reviewed (layer 2, REMARKS.csv)
Coach: sign-in, sign-up, forgot password, onboarding, Today, class attendance, class photos and consent, I cannot teach today, Schedule, Post, Students, student profile, Fees, Menu, Families, My Teaching Path, Child cards, My Class Page, Quick start, Reports, Messages and announcements, Trials, Batches, Profile and verification, Listing, Settings and account, Activity history. Parent: sign-in, Home, Explore, Week.

## Results (265 RD rows)
PASS 86 (P1 42, P2 44) · FAIL 38 (P1 31, P2 7) · BLOCKED 0 · NOT APPLICABLE 0 · NOT RUN 141 (P1 122, P2 19). Main NOT RUN reasons: needs a real phone, a physical screen reader or real WhatsApp delivery (41); Parent PRD sections not built (11); big-data academy has no parents (8); feature state not created this round: share kit, photo uploads, roster scan, WhatsApp, receipts (21); keyboard script did not locate a control or flow not scripted (rest).
No new defects; re-checks in DEFECTS.md (QA-DEF-2203 partly reproduces for attendance radios although listed fixed).

## Console and network
Coach audits: no console errors on the audited screens. Parent: POST rpc/send_parent_signal 403 (ended class, QA-DEF-2102). Recovery: request failure shown as connection error (QA-DEF-1909).

## Leftover fictional data (kept, per founder decision 6 Dec)
Accounts: qa-q39-r2a-coach@example.test (Q44 Test Academy; students Ria, Aarav, Kabir (archived), Anaya Test; batch/class "Q44 Maths Evening" 6 Dec 19:30, class 20 Dec 18:00), qa-q39-r2a-big@example.test (Q44 Big Academy, academy id 797822b4-1f6c-4f65-b184-67a63ed9815e: 20 batches, 500 students, 1,044 classes, 26,000 attendance marks, today's attendance saved for one batch), qa-q39-r2a-onb@example.test (no workspace), qa-q39-r2a-parent@example.test (Q44 Test Family, child Ria Test, connected to Q44 Test Academy). Passwords were never stored or printed.

## Verification
`npm run check` on 812263dd (this branch): typecheck OK; unit 303 files, 3039 passed + 2 expected fail; component 119 files, 838 passed; check:docs 0 problems; check:v4-register OK; exit 0.

## Independent review Q49 (6 Dec), applied by Q18
48 big-data rows that were PASS on host-screen timing alone (one shared screenshot per host screen) were downgraded to NOT RUN in testing/test-pack/scenarios.csv: the feature action itself was not timed or shown with big data. The timings stay in actual_result. Re-verify per feature in a later round.
