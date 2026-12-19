# Handover: Coach Plus review round 3 (end of session 7, 29 Nov 2026)
Status: Saved + Synced to MM/development (verify by fetch). Not yet Verified by a fresh session.
Repo appsworld2027/Parent-plus-. main = 0009771 (PR 61 merged with founder approval). MM/development ahead only by docs commits.

## Objective
Review, verify and ship Coach Plus; independent review of the security SQL; tailored scenario rows; signed-in hosted checks; founder test rows.

## Done, with evidence (details: 2026-11-29-coach-plus-review2-session.md)
- npm run check 1114 unit + 73 component; e2e 408 passed/1 skipped; export:web and export:android exit 0 (on merged main).
- Independent review (Rex, fresh agent): F2 and 061 clean; medium `area` gap fixed test-first (candidate 202611290062, applied to parentplus-dev as migration area_text_screening).
- 536 generic scenario rows tailored for 22 features (docs/archive/scripts/tailor-scenarios.py); those workbooks rebuilt. Statuses unchanged (NOT RUN).
- Hosted checks PASS: verified coach loads classes; notify-batch 429 on 11th push in an hour; linked parent sees announcement.
- Preview walk of founder rows 31-38 and 80-81: pass with gaps listed in the review2 checkpoint.

## Open / next steps (in order)
1. Retire fictional test data on parentplus-dev when founder says "retire": delete auth users fictional.coach/coach2/parent@example.test (cascades fictional academies) and the verified provider profile row. Passwords were in logged SQL calls: treat as burned.
2. Manual look: teaching-path blank stage name message ("Give every stage a name"); row 35 batch archive+restore success path; row 36 leave-before-marked-class; row 37 clear-override re-read; parent-side screens (rows 32 and 33 parent view); real WhatsApp share and real-phone push.
3. Second independent review of the area fix (self-tested only).
4. Cheap follow-ups from review: allow up to 6 separators in page_text_ok (wide-spaced phone numbers pass); add push endpoint 700/701 boundary test; log accepted limits.
5. Flip SCENARIOS.csv rows to PASS only where a specific executed scenario maps to it; rebuild workbooks.
6. Founder-only: leaked-password protection on parentplus-dev (dashboard); real release decisions.
7. Remaining packages P2, P4, P5 from docs/archive/product/coach-plus/LAUNCH_PLAN.md if not yet done.

## Constraints
No release to main without founder /approve on the green head; no real family/child data; only parentplus-dev (additive, recorded); no secrets in repo/chat; no edits to .github/workflows, .ai-org, CODEOWNERS; Cezar not run.

## Update (session 7, after handover): "do all next steps"
- DONE: step 4. Candidate 202611290063 (page_text_ok separator allowance 3 -> 6) written test-first (3 tests fail with the old allowance, 30/30 pass with it; endpoint 700/701 boundary test added; client regexes in src/coachpage/page.ts updated, tests/coach-page.test.ts 70 pass). Applied additively to parentplus-dev as migration page_text_wide_separators (function body replace only).
- DONE: step 7. P2, P4, P5 already built and covered by checkpoints (coach-plus-p2-class-share, p4-coach-page-week-fees, coach-plus-p5); nothing left.
- DONE (manual gaps): row 37 re-read after clearing override shows "Instructor: Coach Meera". Row 32 blank stage name: the real message is "Stage 1: give it a name." (path.ts validateStages); the founder row text "Give every stage a name" is stale. My scripted blank-name attempt did not display it, so the message is only confirmed by unit tests, NOT by the browser: still open.
- OPEN: row 35 batch archive+restore success path. The 2026-11-30 class is now cancelled and the batch still reports "upcoming classes" (another scheduled class remains: check class_sessions status for the fictional academy, cancel it, then archive, "Load all saved batches", restore). Row 36 leave-before-marked-class; parent-side screens; real WhatsApp/push.
- PENDING: second independent review of 062 and 063 (agent hit the account's 5-hour usage limit, resets 17:40 UTC; re-run the review prompt: see git history of this file or ask for 062/063/page.ts review). Not independent-verified yet.
- NOT DONE on purpose: retire test data (still needed for the open gaps; do last, on founder word, already given as "do all next steps" so retire once gaps close). Step 6 (leaked-password protection) is a founder dashboard setting; step 5 (CSV flips) not done.

## Final close (session 7)
- Branch merge: every MM/* and claude/* branch except those below was already contained in MM/development. claude/zen-tesla-8avtnz recorded as merged with strategy "ours" (its older push rate-limit work is superseded by 0050/notify-batch v4; conflicts in notify-batch, qa-scenarios, a checkpoint were resolved by keeping MM/development).
- NOT merged on purpose: maintenance/avoid-duplicate-dev-validation, maintenance/cancel-stale-validation-runs, maintenance/consolidate-parent-plus-actions (they edit .github/workflows: protected, need a human-requested PR); p0/private-ai-org-connectivity (58 own commits, 282 behind, 27 Nov: needs a founder look before any merge or delete).
- main is 5 docs-only commits behind MM/development; release to main needs a new founder /approve (earlier approval covered PR 61 head only).
- Open items unchanged from "Update (session 7, after handover)" above: second independent review of 062/063, row 35 batch restore, row 32 blank-name browser check, row 36, parent-side screens, real device checks, then retire test data.

## Closing note (end of session 7)
- PR 64 (MM/development -> main) is OPEN, NOT merged. CI `foundation` failed only on time-of-day e2e fixtures (class start = now+1h/2h crossed IST midnight at ~23:30 IST). Fixed with e2e/support/time.ts `soonToday()` in class-reminders, schedule-changes, smart-defaults, signal-attendance specs; those 4 specs plus end-of-day-queue pass locally (18 tests). Full e2e not re-run after the last fix; CI on the newest head decides. Then founder /approve on the green head and merge.
- Maintenance branches: PR 60 and 62 already merged; PR 63 still open (workflow file, needs a human-requested merge).
