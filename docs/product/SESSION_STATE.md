# Session state: one pointer
**Current (30 Nov 2026, end of session 8):** G1-G6, G8 and G9 slices 1-2 are built, independently reviewed, applied to parentplus-dev (migrations 075-078 and the G6 account_closure one are in `docs/engineering/DATABASE_CHANGES.md`) and merged into `MM/development`. G7 (staff and roles) and G10 (restyle) are contracts only (`docs/product/staff-roles/ACCEPTANCE.md`, `docs/product/coach-plus-restyle/ACCEPTANCE.md`). Two independent G6 builds existed; the one in `MM/development` (kind-checkins, academy-reports, account-export-closure) is wired, the other (`src/checkins/CheckinsCard.tsx`, `src/reports/ReportsCard.tsx`, `src/settings/*`) is kept, tested, unwired. Both lost their `src/reports/*` sources to the `.gitignore` rule `reports/` (now `/reports/`); the wired academy report was rebuilt from its tests.
Latest checkpoints: `docs/product/checkpoints/2026-11-30-g9-pilot-polish.md`, `2026-11-30-g8-support-cases.md`, `2026-11-30-g6-checkins-reports-settings.md`, `2026-11-30-session-8-close.md`.
Read, in order:
1. `AGENTS.md` (Part 1 founder master instruction, then the repository rules).
2. `docs/product/coach-plus/BUILD_PLAN_PROTOTYPE_GAPS.md` (next work, packages G1-G10, order, decisions).
3. `docs/product/coach-plus/PROTOTYPE_TRACE.md` (what is built, per prototype step).
4. `docs/product/checkpoints/2026-11-30-g6-checkins-reports-settings.md` (latest) and `docs/product/checkpoints/2026-11-30-g1-g4-prototype-gaps.md` and `docs/product/checkpoints/2026-11-30-docs-rearrangement.md` (what was done and checked, traps).
5. `docs/product/checkpoints/2026-11-29-session7-handover.md` for earlier Coach Plus state. Founder skipped test-account retirement and password-protection reminders until launch-ready (`docs/product/OPEN_ISSUES.md`).

Older running notes are history: `docs/product/checkpoints/2026-11-27-to-29-session-state-log.md`.

Resume prompt: "Use anuman-operating-system. Fetch MM/development; read docs/product/SESSION_STATE.md and docs/product/checkpoints/2026-11-30-session-8-close.md. First a fresh-clone check (npm ci, npm run check, Playwright, exports) and fix what is red; then G10 then G7 per their ACCEPTANCE.md. Name Superpowers skills used; no .github/workflows, .ai-org, CODEOWNERS or e2e/acceptance edits; do not claim Cezar ran."

## 30 Nov 2026 (session 8): CONTINUE
G6, G8, G9 (slices 1-2) reviewed, fixed, migrations 075-078 applied to parentplus-dev; G7 and G10 are contracts only. Checkpoints: docs/product/checkpoints/2026-11-30-g8-support-cases.md and 2026-11-30-g9-pilot-polish.md. No switch trigger was true (an early SWITCH note was an error and is removed).
Resume prompt: "Use anuman-operating-system. Fetch MM/development; read docs/product/SESSION_STATE.md and the files it lists. Start package G8 (support-cases) from docs/product/coach-plus/BUILD_PLAN_PROTOTYPE_GAPS.md, then G9, G7, G10 in order (G1-G6 are done and on MM/development). Use Superpowers (writing-plans, test-driven-development, verification-before-completion) and name them; independent review by a fresh agent that runs the tests; update PROTOTYPE_TRACE.md, scenarios, workbook and founder test row per package; no .github/workflows, .ai-org, CODEOWNERS or e2e/acceptance edits; do not claim Cezar ran."
