# Session state log, 27-29 Nov 2026 (history; moved from docs/product/SESSION_STATE.md on 30 Nov 2026 — it named three different "current" starting points; the lines below are dated records, not instructions)

# Session state
**CURRENT (29 Nov 2026): read docs/product/coach-plus/START_HERE.md, then docs/archive/checkpoints/2026-11-29-coach-plus-handover.md. Older notes follow.**

**Latest checkpoint (read this first): docs/archive/checkpoints/2026-11-28-coach-parent-backlog.md** (branch claude/zen-tesla-8avtnz). The notes below are an older running log.

# Log — 2026-11-27 (branch claude/wizardly-ritchie-43u2va)
Built and pushed this session, touched tests only (no full suite since the last full `npm run check`: 549 unit pass; full browser suite NOT re-run since cf4b285):
- M2-06 parent-quick-signals: SQL candidate 202611270023, parent buttons, coach "From parents today", tests (7 DB, 5 browser). Details: docs/product/parent-quick-signals/CHECKPOINT.md.
- M2-41 needs-you-fees-overdue: Needs you overdue item, Fees overdue first; tests tests/overdue-fees.test.ts (6), e2e/needs-you-fees.spec.ts (4). AC-14 TEST receipts NOT covered.
- C1.2/C1.3 provider screens were built by another session (see docs/archive/checkpoints/provider-checkpoint/CHECKPOINT.md).
Founder-gated, not done: apply candidate SQL to hosted DB; release to main; real-device runs.
To run browser specs here: PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium npx playwright test <spec> --trace off
Next: class-announcements (M2-50) from docs/product/BACKLOG.md: contract, then build. Then one full browser suite before founder testing.
Rules: touched tests only; no agents; cheapest model; ask only for hosted DB, paid services, release to main.

## Founder standing permission (27 Nov 2026, in chat)
"Do automatically going forward. All permission granted by default." Applies to routine work including applying additive migrations to the dev project parentplus-dev, without asking each time. Still never: destructive changes to existing data, secrets exposure, paid services, release to main without founder /approve. Report every hosted change.
## Hosted DB log
- 2026-11-27 parent_quick_signals applied to parentplus-dev (parent_signals table, send/withdraw/get functions). Verified RLS on, anon blocked. Provider migrations (C1.2/C1.3) were applied earlier today by the other session.
Update: class-announcements (M2-50) built, pushed. Checkpoint: docs/product/class-announcements/CHECKPOINT.md. Candidate SQL 202611270026 not applied to hosted DB (founder-gated).
Update (founder said "go with your reco" = apply pending SQL): applied to hosted dev DB parentplus-dev (zcgcnycnanqkbdlwojln) via Supabase migrations "parent_quick_signals" (202611270023) and "class_announcements" (202611270026). Pre-checked: prerequisite tables/unique keys present, new tables absent. Post-check: RLS on, authenticated SELECT only, no anon grants. Advisors flag the 5 new functions as signed-in-executable SECURITY DEFINER, the same intentional pattern as the rest of the app (each checks auth.uid()/ownership). NOT applied: workspace candidates 015-021, 0022 verified-email gate. NOT run: live-app signed-in run of these features.
Next (reco b): core coach journey on a real phone: attendance, feedback, fees.
Update: final full browser suite 254 passed, 1 skipped, 0 failed (run on 56399ab; SQL applied later by another session).
Update (28 Nov): attendance-patterns (M2-12), fee-receipts, child-progress-timeline built; contracts in docs/product/<slug>/ACCEPTANCE.md; scenarios QA-236..267 in testing/qa-scenarios.csv; workbook testing/qa-scenarios.xlsx (rebuild: python3 docs/archive/scripts/build-qa-workbook.py). No DB changes. Full suite: see commit message of next commit. NOT RUN: AP-11 live RLS, FR-09 device share sheet. Backlog empty; next: ask founder for priorities.
Update (28 Nov, 2): schedule-changes (M2-05), end-of-day-queue (M2-17), spotlight-rotation (M2-18) built; contracts in docs/product/<slug>/ACCEPTANCE.md; QA-268..293 in testing/qa-scenarios.csv; workbook rebuilt. e2e mock now supports window.__failTables (real failure injection); negative browser checks wait 1.5s to avoid races. No DB changes. NOT RUN: SC-08 failure injection for class saves. Next candidates: M2-04 reminder drafts, M2-09 smart defaults, M2-34 fee reminder ladder.
Update (28 Nov, 3) founder feedback: build COMPLETE pieces, think about real usage. Schedule changes now notify linked families through the existing batch announcement (cancel, restore, move, holiday; optional note; retry for failed notices). Alerts and receipts can open WhatsApp to the parent on file; spotlight lines open Feedback. Rule going forward: every coach action that affects families must also reach families, and every alert needs a next action. Remaining honest gaps: unsent-notice retry is on-screen only; Edit-form notice path has pure tests only; no push/SMS until M2-40.
Update (28 Nov, 4): founder reminded that ALL permissions are pre-approved; never ask again except where credentials/accounts only the founder holds are needed. Built: parent "new from your coach" banner (M2-40 in-app), fee reminder ladder on WhatsApp (M2-34), one-tap class reminder (M2-04). Push to a closed phone is NOT built: needs expo-notifications + Firebase (FCM) project key from the founder + new Android build + token table + sender function. Next candidates: M2-09 smart attendance defaults, M2-07 holiday calendar, M2-23 monthly report.
Update (28 Nov, 5): Founder wants NO local machine dependency and NO pauses. Built browser (web) push for the Parent website: candidate 202611280030_web_push.sql applied to parentplus-dev (tables push_subscriptions, push_settings; functions save/remove_push_subscription, push_targets, push_forget); Edge Function notify-batch deployed (verify_jwt on, source in supabase/functions/notify-batch/index.ts); VAPID key is generated by the function on first use and stored in push_settings (service role only; never in chat or repo). public/sw.js service worker. Parent card turns alerts on/off; coach announcements, reminders and schedule notices trigger pushes. NOT verified: a real push arriving in a real browser (needs live sign-in). Native Android push would need a Firebase key and is parked. User is already in Auto mode; remaining prompts on hosted DB actions are outside my control; do not tell the founder to change mode.
# Session state — 2026-11-27 (branch claude/wizardly-ritchie-43u2va = MM/development)
Standing founder rules: blanket approval for the recommended option, never stop to ask; credit control (switch when the session is long); touched tests only, full suite once before founder testing; no agents; every feature gets a locked spec, browserless tests, a scenario workbook (testing/workbooks/<slug>.xlsx via python3 scripts/scenario-workbook.py <slug>) and its link given to the founder. Founder will test after 4-5 major features, on the Vercel link only.
Built and green on MM/development: coach-needs-you, needs-you-fees-overdue (M2-41), parent-quick-signals (M2-06), class-announcements (M2-50), coach-spotlight (M2-18), C1.1 login, C1.2/C1.3 provider.
Evidence: full browser suite 272 passed 1 skipped (before Spotlight); Spotlight 14/14 locked + 52 touched browser specs pass; npm run check green; CI browserless report workflow live (PR #55 merged).
FIRST: backfill SCENARIOS.csv + workbook for coach-needs-you, parent-quick-signals, class-announcements (npm run check:features lists the gaps). NEXT (BACKLOG order): attendance-patterns (M2-12), fee-receipts (M2-35), child-progress-timeline (M2-21). Per feature: ACCEPTANCE.md, locked e2e/acceptance spec, build, tests/*.test.ts + tests/component, SCENARIOS.csv, workbook, tick BACKLOG, commit and push to MM/development. Then one full suite before founder testing.
Not done: independent review of all self-built features, real device, hosted data checks, axe scans. Cezar not installed here; Superpowers is used.
Hosted dev DB parentplus-dev has applied: provider C1.2/C1.3, parent_quick_signals, class_announcements. NOT applied: workspace candidates 015-021, verified-email gate 0022. Founder-gated: release to main, production data, paid services, email service (parked).
Run browser specs: PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium npx playwright test <spec> --trace off
Founder test script: docs/product/FOUNDER_TEST_SCRIPT.md (add Spotlight row when testing).
Workbooks: testing/workbooks/needs-you-fees-overdue.xlsx, testing/workbooks/coach-spotlight.xlsx

## 29 Nov 2026 (session 4)
Current handover: docs/archive/checkpoints/2026-11-29-coach-plus-handover.md (last Update). Coach Plus build items 0 and 1 done; slice A groundwork committed but paused and not wired in; Superpowers fix done. Cezar not run.


## Session 5 end (29 Nov): SWITCH recommended
Long session (many tool calls, two review rounds). State: see docs/archive/checkpoints/2026-11-29-coach-plus-handover.md (updates session 5, 5b) and docs/archive/product/coach-plus/LAUNCH_PLAN.md. Next step: founder chooses fan-out; first package P1 (teaching path B3) or P2.
Resume prompt: "Use anuman-operating-system. Fetch MM/development; read docs/product/coach-plus/START_HERE.md, LAUNCH_PLAN.md and the last Update of docs/archive/checkpoints/2026-11-29-coach-plus-handover.md. Work package <P1..P6> from LAUNCH_PLAN.md. Use the Superpowers skills and name them; independent review by a fresh agent that runs the tests; scenarios, workbook, founder row; no .github/workflows or .ai-org edits; do not claim Cezar ran."

## Session 6 end (29 Nov): SWITCH
Done: P1 teaching path B3 (reviewed, fixed), P3 child card + trial requests built. Checkpoints: docs/archive/checkpoints/2026-11-29-p1-teaching-path-b3.md, 2026-11-29-p3-child-card-trials.md. Hosted parentplus-dev: 3 additive migrations (teaching_path, teaching_path_review_fixes, trial_requests).
Next: (1) fresh independent review of P3 that runs tests; fix findings; (2) full browser suite + export:android (P6); (3) packages P2, P4, P5 from LAUNCH_PLAN.md.
Resume prompt: "Use anuman-operating-system. Fetch MM/development; read docs/product/coach-plus/START_HERE.md, LAUNCH_PLAN.md, SESSION_STATE.md (Session 6) and docs/archive/checkpoints/2026-11-29-p3-child-card-trials.md. First run an independent review of P3 (child card, trial requests), then continue with the next package. Name Superpowers skills used; no .github/workflows or .ai-org edits; do not claim Cezar ran."


## 29 Nov (review session) — see docs/archive/checkpoints/2026-11-29-coach-plus-review-session.md
State: MM/development holds the reviewed fixes; hosted parentplus-dev has coach_page_text_screening and _2 (additive). Check 1113+73, e2e 408/1 skipped, exports 0. Next: round-2 independent review, tailor scenario rows, preview click-through, security apply only after founder go. Handover status: Saved + Synced; not yet Verified by a fresh session.

## Session 7 end (29 Nov): SWITCH
Current handover: docs/archive/checkpoints/2026-11-29-session7-handover.md. main merged (PR 61). Next: retire test data on founder word, manual gaps, second review of area fix.
Resume prompt: "Use anuman-operating-system. Fetch MM/development; read docs/product/SESSION_STATE.md (Session 7) and docs/archive/checkpoints/2026-11-29-session7-handover.md. Do open items in order; name Superpowers skills used; independent review by a fresh agent; no .github/workflows, .ai-org or CODEOWNERS edits; do not claim Cezar ran."
