# Claude Code entry point — Parent Plus

@AGENTS.md

The framework, authority order, rules, product sources and founder directives are in AGENTS.md (imported above). Task routing and the document index are in `docs/README.md`. Live project state is `docs/product/SESSION_STATE.md`. Nothing is restated here; this file only adds what is specific to Claude Code.

## Claude Code specifics
- **Skills** live in `.claude/skills/` (byte-for-byte copy of `.agents/skills/`, enforced by `tests/superpowers-setup.test.ts`). A SessionStart hook (`.claude/hooks/superpowers-session-start.sh`) loads `using-superpowers` at startup, resume, clear and compact; do not move that file or the hook.
- Before any action (reading code, asking a question, editing, running a command), invoke the relevant skill with the Skill tool; a 1% chance it applies is enough. For every feature or enhancement use `superpowers:writing-plans` before code (the wave files are already approved plans) and `superpowers:test-driven-development` while building (test first, shown failing, then passing). Before saying anything is done, fixed or passing, or before a commit, push or PR, use `superpowers:verification-before-completion`.
- Name each skill you used in the reply or checkpoint ("Used: writing-plans, test-driven-development, verification-before-completion"); if one was not used, say so and why. `superpowers:brainstorming` does not wait for approval here (RULES-DETAIL.md section 8, 29 Nov 2026).
- The Stop hook `.claude/hooks/quality-gate.sh` runs the checks of `npm run check` when you try to finish (at most 5 rounds, then label `ai:blocked`). Content that passed is not checked twice, so run `npm run check:gate` in the background first (about 11 minutes; only text changed: about 5). `QUALITY_GATE=off` is for founder-only manual sessions.
- Founder master instruction (AGENTS.md A5) outranks every skill: decide, record in one line, continue.
- **Documentation (AGENTS.md A16)**: before product or testing work read `docs/MASTER_INDEX.md`, then `docs/product/PRODUCT_MASTER.md` and the feature's `ACCEPTANCE.md`, or `docs/quality/QA_MASTER.md` and `qa/ai-qa/README.md` (QA instructions). Check the index before creating any document; never recreate a spec or make Final/V2/duplicate files. Archived or SUPERSEDED documents are history, never requirements. When a feature changes, update its spec, scenarios, acceptance criteria and traceability in the same change, and log any conflict in PRODUCT_MASTER section 4.
