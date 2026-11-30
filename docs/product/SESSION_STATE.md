# Session state: one pointer
**Current (30 Nov 2026):** G1-G6 are built and pushed (G1-G5 reviewed and applied to parentplus-dev; **G6 checkins-reports-settings built, `npm run check` green, but independent review NOT done and migration 075 NOT applied**). Branch `claude/modest-bardeen-kij990` (contains G1-G5). Next work: review G6, then G8, G9, G7, G10.
Read, in order:
1. `AGENTS.md` (Part 1 founder master instruction, then the repository rules).
2. `docs/product/coach-plus/BUILD_PLAN_PROTOTYPE_GAPS.md` (next work, packages G1-G10, order, decisions).
3. `docs/product/coach-plus/PROTOTYPE_TRACE.md` (what is built, per prototype step).
4. `docs/product/checkpoints/2026-11-30-g6-checkins-reports-settings.md` (latest) and `docs/product/checkpoints/2026-11-30-g1-g4-prototype-gaps.md` and `docs/product/checkpoints/2026-11-30-docs-rearrangement.md` (what was done and checked, traps).
5. `docs/product/checkpoints/2026-11-29-session7-handover.md` for earlier Coach Plus state. Founder skipped test-account retirement and password-protection reminders until launch-ready (`docs/product/OPEN_ISSUES.md`).

Older running notes are history: `docs/product/checkpoints/2026-11-27-to-29-session-state-log.md`.

Resume prompt: "Use anuman-operating-system. Fetch MM/development; read docs/product/SESSION_STATE.md and the files it lists. First get an independent review of G6 and apply migration 075, then start G8, G9, G7, G10 from docs/product/coach-plus/BUILD_PLAN_PROTOTYPE_GAPS.md in order (G1-G6 built; work is on branch claude/modest-bardeen-kij990). Use Superpowers (writing-plans, test-driven-development, verification-before-completion) and name them; independent review by a fresh agent that runs the tests; update PROTOTYPE_TRACE.md, scenarios, workbook and founder test row per package; no .github/workflows, .ai-org, CODEOWNERS or e2e/acceptance edits; do not claim Cezar ran."

## 30 Nov 2026 (session 8): CONTINUE
G6, G8, G9 (slices 1-2) reviewed, fixed, migrations 075-078 applied to parentplus-dev; G7 and G10 are contracts only. Checkpoints: docs/product/checkpoints/2026-11-30-g8-support-cases.md and 2026-11-30-g9-pilot-polish.md. No switch trigger was true (an early SWITCH note was an error and is removed).
