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
- Item 1 done: docs/product/coach-plus/GAP_TABLE.md (key gaps: no excused status, no attendance correction/history, no restore for batches/students, no leave-one-batch control, no instructor field, no cancel reason).
- Slice A (item 2) PAUSED by founder request: new files only, NOT wired into App.tsx or the attendance screen yet: src/quickstart/{plan.ts,QuickStart.tsx}, src/safety/{lines.ts,ClassSafetyCard.tsx}, tests/quick-start.test.ts, tests/class-safety.test.ts (11 pass), docs/product/quick-start-safety-card/ACCEPTANCE.md, DECISIONS_LOG.md. Still to do: wire QuickStart into Today (shouldOfferQuickStart; onReady -> setClassLaunch with the new session, navigate Schedule), ClassSafetyCard into the attendance screen, e2e specs, SCENARIOS.csv + workbook, FOUNDER_TEST_SCRIPT row, independent review, preview link.
- Superpowers for Claude Code fixed: 15 skill folders copied to .claude/skills (session-handover kept, identical); SessionStart hook (startup|resume|clear|compact) via .claude/hooks/superpowers-session-start.sh; CLAUDE.md requires skill-before-action, writing-plans + test-driven-development per feature, verification-before-completion before "done", name each skill; AGENTS.md and START_HERE.md: founder direction replaces brainstorming's approval wait, hard gates stay; tests/superpowers-setup.test.ts (6 pass; shown failing when a skill file or the hook entry is removed).
- Cezar: not run; assessment in docs/product/coach-plus/CEZAR_ASSESSMENT.md (unproven, not needed for the build).
- NOT RUN: independent review of anything in this session; real device; preview check. The hook takes effect in NEW sessions only.
- Next: slice A wiring (above), then item 3 (teaching path) per START_HERE.md.
