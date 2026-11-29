# Checkpoint: Coach Plus P2 — one-minute class close and share kit (slice C)
Product: Coach Plus · Feature: coach-plus-class-share · Stage: independent review done (CONDITIONAL), findings fixed, awaiting re-check · Agent: Dev (Claude) · Branch MM/coach-plus-p2 → MM/development · Status: Saved locally (see git log for sync)
## Objective
START_HERE item 4: after attendance is saved, notice up to 3 children (Spotlight rule), quick observation taps, class update preview, WhatsApp link share, no individual child detail in group text, AI only drafts, manual path on failure, nobody present without coach save.
## Decisions
D-C1..D-C6 in docs/product/coach-plus/DECISIONS_LOG.md (AI-drafted under founder direction; not separately approved).
## Done, with evidence
- src/classshare/plan.ts (rules), ClassCloseKit.tsx, wired in ClassesScreen after saved attendance.
- tests/class-share.test.ts 11 pass (mutation of the name guard made 2 fail, then restored); tests/component/ClassCloseKit.test.tsx 3 pass; e2e/class-share.spec.ts 6 pass + class-safety and smart-defaults e2e 7 pass (fixture backend, local Chromium via PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium).
- npm run check: 807 unit pass + 2 expected fail; 30 component pass; tsc clean.
- Workbook testing/workbooks/coach-plus-class-share.xlsx: 8 PASS, 24 NOT RUN. FOUNDER_TEST_SCRIPT row 33.
## NOT RUN
Independent review (pending); full e2e suite; export:web/android; real device; screen reader; real AI (template stand-in); hosted login; security/authz scenarios X-007..009 (no new database objects); concurrency double tap X-010; 500-student performance.
## Known limits / traps
- Retry after a lost response on Save notes may report a conflict (revision 0 re-sent); taps are kept, nothing duplicates.
- Update is not delivered in the Parent app (out of scope).
- Name guard ignores name parts under 4 letters and parts shared by 2+ children.
## Next
Independent review by fresh agent; fix findings; merge to MM/development.

## Independent review (Quinn, fresh agent, CONDITIONAL) and fixes
Ran npm run check and 13 e2e: all passed. Findings fixed: name guard now covers the whole academy, shared first names, 3-letter parts, accents/hyphens/Unicode, and exempts only exact academy/class names; lost-response retry with changed taps uses a fresh observation id (a lost-response retry with changed taps could duplicate that child's note); double-tap guard via ref; success messages no longer role=alert.
After fixes: npm run check 810 unit pass + 2 expected fail, 30 component pass; 14 e2e pass (incl. double-tap).
Not fixed / NOT RUN: AC-12 (academy scoping) and AC-13 (parents never see kit) have no dedicated test here; re-review of the fixes; Share only throttled 800 ms (nothing recorded, harmless).
