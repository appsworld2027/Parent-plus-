# Handover: Coach Plus review round 3 (end of session 7, 29 Nov 2026)
Status: Saved + Synced to MM/development (verify by fetch). Not yet Verified by a fresh session.
Repo appsworld2027/Parent-plus-. main = 0009771 (PR 61 merged with founder approval). MM/development ahead only by docs commits.

## Objective
Review, verify and ship Coach Plus; independent review of the security SQL; tailored scenario rows; signed-in hosted checks; founder test rows.

## Done, with evidence (details: 2026-11-29-coach-plus-review2-session.md)
- npm run check 1114 unit + 73 component; e2e 408 passed/1 skipped; export:web and export:android exit 0 (on merged main).
- Independent review (Rex, fresh agent): F2 and 061 clean; medium `area` gap fixed test-first (candidate 202611290062, applied to parentplus-dev as migration area_text_screening).
- 536 generic scenario rows tailored for 22 features (scripts/tailor-scenarios.py); those workbooks rebuilt. Statuses unchanged (NOT RUN).
- Hosted checks PASS: verified coach loads classes; notify-batch 429 on 11th push in an hour; linked parent sees announcement.
- Preview walk of founder rows 31-38 and 80-81: pass with gaps listed in the review2 checkpoint.

## Open / next steps (in order)
1. Retire fictional test data on parentplus-dev when founder says "retire": delete auth users fictional.coach/coach2/parent@example.test (cascades fictional academies) and the verified provider profile row. Passwords were in logged SQL calls: treat as burned.
2. Manual look: teaching-path blank stage name message ("Give every stage a name"); row 35 batch archive+restore success path; row 36 leave-before-marked-class; row 37 clear-override re-read; parent-side screens (rows 32 and 33 parent view); real WhatsApp share and real-phone push.
3. Second independent review of the area fix (self-tested only).
4. Cheap follow-ups from review: allow up to 6 separators in page_text_ok (wide-spaced phone numbers pass); add push endpoint 700/701 boundary test; log accepted limits.
5. Flip SCENARIOS.csv rows to PASS only where a specific executed scenario maps to it; rebuild workbooks.
6. Founder-only: leaked-password protection on parentplus-dev (dashboard); real release decisions.
7. Remaining packages P2, P4, P5 from docs/product/coach-plus/LAUNCH_PLAN.md if not yet done.

## Constraints
No release to main without founder /approve on the green head; no real family/child data; only parentplus-dev (additive, recorded); no secrets in repo/chat; no edits to .github/workflows, .ai-org, CODEOWNERS; Cezar not run.
