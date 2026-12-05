# Checkpoint: Coach Plus handover to Claude Code (29 Nov 2026)
- Stage: ready to build. Base: MM/development fe6ee6f.
- Done: documents and prototype copied to docs/product/coach-plus/; display name changed to Coach Plus in App.tsx, app.json, app.config.js, src/auth/AuthGate.tsx, src/diagnostics.ts (slug, package ID, scheme unchanged); backlog and founder direction recorded.
- Evidence: renamed prototype built; scripted browser checks 44/44, 6/6, 43/43 passed locally (scripts not committed).
- CI on 138b3ef: foundation (workflow includes typecheck, browser tests, web and Android export steps; step logs not read), report, workspace-concurrency, Vercel all succeeded.
- NOT RUN: independent review; real device; manual check of the preview.
- No database or hosted-service change was made.
- Next: START_HERE.md build order, item 0. Done when its table row is met, then continue down the list.

## Update — session 4 (29 Nov): item 0, item 1, slice A groundwork, Superpowers fix
- Item 0 done on MM/development: npm run check 770 unit pass + 2 expected fail, component 20 pass; full browser suite 335 passed, 1 skipped, 0 failed (5.3 min after a ~40 min wait on a slow start); export:web OK; "Parent Plus Coach" absent from app code (remains only in docs/founders text). export:android NOT RUN this session (CI runs it).
- Item 1 done: docs/archive/product/coach-plus/GAP_TABLE.md (key gaps: no excused status, no attendance correction/history, no restore for batches/students, no leave-one-batch control, no instructor field, no cancel reason).
- Slice A (item 2) PAUSED by founder request: new files only, NOT wired into App.tsx or the attendance screen yet: src/quickstart/{plan.ts,QuickStart.tsx}, src/safety/{lines.ts,ClassSafetyCard.tsx}, tests/quick-start.test.ts, tests/class-safety.test.ts (11 pass), docs/product/quick-start-safety-card/ACCEPTANCE.md, DECISIONS_LOG.md. Still to do: wire QuickStart into Today (shouldOfferQuickStart; onReady -> setClassLaunch with the new session, navigate Schedule), ClassSafetyCard into the attendance screen, e2e specs, SCENARIOS.csv + workbook, FOUNDER_TEST_SCRIPT row, independent review, preview link.
- Superpowers for Claude Code fixed: 15 skill folders copied to .claude/skills (session-handover kept, identical); SessionStart hook (startup|resume|clear|compact) via .claude/hooks/superpowers-session-start.sh; CLAUDE.md requires skill-before-action, writing-plans + test-driven-development per feature, verification-before-completion before "done", name each skill; AGENTS.md and START_HERE.md: founder direction replaces brainstorming's approval wait, hard gates stay; tests/superpowers-setup.test.ts (6 pass; shown failing when a skill file or the hook entry is removed).
- Cezar: not run; assessment in docs/product/coach-plus/CEZAR_ASSESSMENT.md (unproven, not needed for the build).
- NOT RUN: independent review of anything in this session; real device; preview check. The hook takes effect in NEW sessions only.
- Next: slice A wiring (above), then item 3 (teaching path) per START_HERE.md.

## Update — session 5 (29 Nov): slice A wired and independently reviewed; slice B1 started
- Slice A wired on MM/development (710d8fc + fixes): QuickStartGate on Today (App.tsx), ClassSafetyCard at attendance (ClassesScreen.tsx), e2e/quick-start.spec.ts (5) + e2e/class-safety.spec.ts (3), SCENARIOS.csv, testing/workbooks/quick-start-safety-card.xlsx, FOUNDER_TEST_SCRIPT row 31. Skills used: using-superpowers, writing-plans, test-driven-development, verification-before-completion, session-handover.
- Independent review (fresh agent quinn-qa, 710d8fc): PASS WITH FINDINGS; ran npm run check + 20 e2e, all pass. Fixed: (1) edit-after-failure duplicates (nextPlan reuses ids), (2) unfinished quick start lost on leaving Today (in-memory pendingStore; not across app restart), (3) stale date (read at save), (5) commas no longer split names. (4) contract wording fixed. OPEN low priority: (6) safety card uses one .in() query for up to 500 ids; failure is safe (warning).
- Evidence after fixes: npm run check 786 unit pass + 2 expected fail, 23 component pass; 5/5 quick-start e2e pass (fixture backend). export:web OK before fixes (re-run pending in CI).
- NOT RUN: SC-04 database refusal re-run (reviewer read the policy only); hosted real login; real device; screen reader; export:android; full browser suite after this change; whether safety_notes table (migration 202611280031) exists on parentplus-dev (ledger note says 014).
- Slice B1 (teaching path rules core) pushed: src/teachingpath/path.ts, tests/teaching-path.test.ts (9 pass), docs/product/teaching-path/ACCEPTANCE.md. B2 (screen + device storage) and B3 (table + RLS + parent read, disposable DB first) NOT built. No independent review of B1 yet.
- Next: B2 coach screen reachable from a batch (device draft, template drafter, approve), then B3; then slice C (item 4).

## Update — session 5b (29 Nov): teaching path B1+B2 built and independently reviewed
- B2 on MM/development: TeachingPathCard on batch detail (src/teachingpath/*, RosterScreen.tsx), device storage only; parents see nothing. Scenarios/workbook/founder row 32 done. Merged another session's test-pack commit 9825bf8 (kept both scenario sets in docs/product/teaching-path/SCENARIOS.csv).
- Independent review (quinn-qa, 1eb1d13): CONDITIONAL PASS. Fixed: load failure no longer reads as empty and cannot overwrite (read error blocks the card; damaged text copied to :damaged key), version numbers validated, 20-version cap, add/remove stages, errors visible in view mode and edits kept on Back, key per batch, 600 ms autosave debounce, stage-numbered validation messages, web "closing the tab clears it" notice.
- Evidence: npm run check 796 unit pass + 2 expected fail, 27 component pass; teaching-path + roster e2e 12/12 pass (fixture backend); export:web OK before these fixes.
- NOT RUN: B3 (table, RLS, parent read) not built; real AI; native SecureStore; screen reader; UI tests for save-failure, Back-after-failed-save, batch switch, non-English near the storage cap; independent re-review of the fixes; hosted/real login.
- Next: B3 (additive migration validated on a disposable database first, record any hosted change), then slice C (item 4). Another session is producing test packs under docs/product/coach-plus-*; check before creating the same slugs.
