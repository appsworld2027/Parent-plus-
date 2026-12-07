# Q15 run log: Coach Plus V5-V8 (6 Dec 2026)

Lane `Claude QA | Q15 | Coach V5-V8` (QA chain, separate from P28). Branch `qa/run-20261206-coach-v5v8` from `origin/MM/development` @ `4ad87d4e`. Own clone `/home/claude/qa-q15`. Cloud session, zero budget, fictional data only, no production.

## 1. Target verification (before any write)
| Check | Result |
|---|---|
| Commit | `4ad87d4e8995c72cd610d97208bcf52c0425ecf9` (MM/development tip) |
| Preview | `curl` HTTP 200 in 0.26 s. Vercel connector `get_deployment`: `dpl_J4gj5qmikoWb5SJYYZkBmbCdqp2D`, state READY, `githubCommitRef` MM/development, `githubCommitSha` 4ad87d4e…; GitHub commit status `Vercel` = success |
| Backend | served bundle `index-0b32a339….js` contains only `https://zcgcnycnanqkbdlwojln.supabase.co` (= `config/public-client.json`, parentplus-dev) |
| Browser | headless Google Chrome `/usr/bin/google-chrome --no-sandbox` via `@playwright/test` `chromium.launch` |

## 2. Permissions (asked, granted, used)
- Used: app sign-up for three fictional accounts (no e-mail confirmation until launch, founder 5 Dec), signed-in writes through the real UI on parentplus-dev, Vercel connector (read), local vitest.
- Refused to this session: editing the allow-list of the safety guard in `qa/hosted/write-journeys.spec.ts` (permission classifier). Not worked around; recorded as QA-DEF-1501 for the guard owner.
- Not available: Supabase service-role key (`SUPABASE_DEV_QA_SECRET_KEY` not in this sandbox), so `qa_cleanup_parent_plus_run` and Auth user deletion could not run (see section 7).

## 3. Fictional data (run `q159a0a5`)
Accounts created through the app's own sign-up at 08:3x IST: `qa-coach-q159a0a5@example.test`, `qa-parent-q159a0a5@example.test`, `qa-staff-q159a0a5@example.test`. Passwords were random, kept only in `/tmp` (0600) outside the repository and never printed. Invitation codes are redacted in screenshots.

Created through the UI: academy `QA-q159a0a5-Academy` (INR, Asia/Kolkata); batches `QA-q159a0a5-Batch` (₹2,500) and `QA-q159a0a5-Unassigned-Batch` (₹1,000); students `QA Student q159a0a5` (record 7c7459dd…, left batch after 2026-12-06), `QA Second q159a0a5`; 3 classes on 6 Dec + attendance; parent family `QA-q159a0a5-Family` with `QA Child q159a0a5`, approved connection; invoices Dec (voided), Jan for QA Student (ledger 78109a9f-1e81-45ac-87fa-15fd55edc66a: ₹500 reversed, ₹100 credit, ₹2,400 received, dispute open), Jan for QA Second (₹50 credit); payment settings (UPI `qa-coach.q15@examplebank`, payee `QA Coach Q15`); fee plan version ₹2,700 from 2026-12-07; staff Coach role for the staff account; parent invitation for `qa-parent2-q159a0a5@example.test` (never claimed); workshops `<script>alert(1)</script>` and `QA Clay Camp q159a0a5` (cancelled, 1 enrolment with kit); venue note + rental end; 4 trial requests (one accepted, seat held 48 h); provider profile `Fictional Coach Q15` (not submitted); My Class Page draft; monthly card approved; teaching path draft (browser storage only).

## 4. What ran (in order)
| # | Script / command | Purpose | Result |
|---|---|---|---|
| 1 | `scripts/signup.mjs` | 3 accounts via app sign-up | 200 ×3; coach/staff land on academy onboarding, parent on family setup (`Q15-SETUP--signup-*.png`) |
| 2 | `npx playwright test` on `qa/hosted/write-journeys.spec.ts` (temporary local config adding `executablePath`, removed after) with `QA_DEPLOYMENT_URL` = preview | existing signed-in write journeys | 24 tests: 14 passed, 10 failed (5 by guard allow-list or test text drift = QA-DEF-1501, 3 by QA-DEF-902, 2 skipped by failed prerequisite). `write-journeys/WRITE-JOURNEYS.csv` |
| 3 | `vitest` lane suites, normal and `V4_STRICT=1` | browserless layer for Unit/Database/Component rows | normal 593/593; strict 588/593 (S-27 T9, S-28 T4-T7 red, blocked by P44); component strict 59/59; feature components 117/117; oracle money + auth strict 83/83. `vitest-*.json` |
| 4 | `scripts/explore.mjs mobile|desktop` | every menu row at 390x844 and 1280x800 | `explore/explore-390.json`, `explore-1280.json`, `explore/Q15-EXP-*.png` |
| 5 | `money1..money6.mjs`, `offline1.mjs` | UPI/payee validation, fee versions, invoices, payments, reversal, credit, dispute, void, receipt, reconciliation, parent side, offline | see results.csv |
| 6 | `fam1..fam3.mjs`, `leave1.mjs`, `leave2.mjs` | Families ring, invite negatives, invitation, connected view, leave dates, parent access | see results.csv |
| 7 | `camp1.mjs`, `camp2.mjs` | workshops/camps validation, fee + kit, double taps, cancel | see results.csv |
| 8 | `staff1..staff4.mjs` | staff person/assistant validation, Coach-role workspace, fail-closed writes | QA-DEF-1507 |
| 9 | `page1.mjs`, `page2.mjs`, `profile1.mjs` | My Class Page rules, profile, verification gate | QA-DEF-1508 |
| 10 | `batch1.mjs`, `batch2.mjs`, `trial1.mjs`, `trial2.mjs` | venue/rental warning, trial requests, propose, accept + 48 h hold | |
| 11 | `path1.mjs`, `card1.mjs` | teaching path (promise guard), monthly card, reports months | |
| 12 | `a11y.mjs` | axe (wcag2a/aa/21aa/22aa), overflow, <24 px targets, 15 screens × 2 sizes | `diagnostics/a11y-layout*.json`, `Q15-A11Y-*.png` |
| 13 | `build_remarks.py`, `build_results.py` | REMARKS.csv, results.csv, pack rows | 134 rows written |

## 5. Timings, console, network
- Sign-in (click → token response): 0.69 s at both sizes. Screen switch by menu without reload: 3-65 ms to network idle on every in-scope screen (a11y run). Menu-to-screen including a full page reload (explore run, includes a fixed 1.2 s wait): 2.8-4.3 s typical; one outlier: Profile and verification 16.3 s at 1280x800 (single occurrence; Listing 6.1 s, Staff 6.5 s, Support 8.1 s in the same pass).
- Manual payment confirm to refreshed balance ≈ 3.5 s (includes 3 s fixed wait); payment details save 0.83 s.
- Uncaught page errors: 0 in every script. Console errors: only the browser's "Failed to load resource" lines for the HTTP errors below.
- HTTP ≥ 400 seen (all expected refusals unless noted): 403 `save_coach_page` (no profile yet, QA-DEF-1508), 403 `get_coach_families` and `student_safety_flags` for Coach-role staff (QA-DEF-1507), 403 `create_workshop` for Coach-role staff (correct fail-closed), 400 `create_workshop` (raw constraint errors, QA-DEF-1505), 400 `grant_assistant` (unknown e-mail, correct), 409 `set_fee_plan` (duplicate start day, QA-DEF-1502), 409 `enrol_in_workshop` (second enrol, correct).
- Aborted requests in the explore run are from deliberate page reloads.
- Layout: no horizontal overflow and no target under 24 px on any of 15 screens at either size. axe: 0 violations except Staff and roles at 1280x800 (QA-DEF-1510).

## 6. Status counts (134 rows: coach-w1-families, coach-w3-money, coach-w4-business, coach-w5-tutor-extras + 10 S-27..S-46 traced V4/V8 rows)
PASS 80 · FAIL 18 · NOT RUN 36 · BLOCKED 0. Per feature in `results.csv`. 30 PASS rows are Unit/Database/Component rows passed by the browserless strict run at 4ad87d4e (non-UI evidence); every UI PASS has a screenshot.

NOT RUN reasons: no second family/academy account in this run (privacy rows), no large fictional data set (empty/large/performance rows), no screen reader in the sandbox, two-device concurrency not exercised, network-off only exercised for money, real phone UPI app (SC-027), and the 10 V4 class-day/V8 hardening functional rows outside this lane's hands-on slice (browserless strict green noted per row).

## 7. Cleanup and leftovers
Cleanup **not done**: the service-role key needed by `qa_cleanup_parent_plus_run` and Auth user deletion is not in this sandbox, and deleting through the SQL connector is a destructive action on shared DEV data that this lane did not take. In-app, the Clay camp was cancelled, the December invoice voided and the parent invitation left unclaimed (expires in 48 h). Leftover fictional rows (all `q159a0a5`, `QA-` prefixed, `example.test`): the three Auth users above, the academy and everything in section 3, including `academy_payment_settings` and `fee_plan_versions` rows (QA-DEF-301 tables) and workshops/workshop_notices. Next hosted write-journey run with the service key, or the QA orchestrator, should remove them.

## 8. Skills
Used: verification-before-completion (npm run check, git diff and evidence-path checks run and read before commit). Not used: session-handover (lane subagent briefed by its caller; lane state recorded in testing/QA_SESSION_STATE.md), writing-plans / test-driven-development (QA run, no product code), systematic-debugging (no fix attempted; defects filed for build lanes).
