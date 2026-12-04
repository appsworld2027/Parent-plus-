# Claude entry point — Parent Plus

@AGENTS.md

**Current build direction (4 Dec 2026), read before anything else:** `docs/product/coach-build/00-OPERATING-BRIEF.md`, then `docs/product/coach-build/README.md`. They set the current source of truth, the build order (waves, not `BACKLOG.md`), quality bar and autonomy. Where they disagree with `docs/product/coach-plus/START_HERE.md`, `BACKLOG.md` or `SESSION_STATE.md`, they win. Child content stays inside the app (never WhatsApp).

**V4 build plan and prompt (4 Dec 2026):** before work, read `docs/product/coach-build/PROMPT-FOR-CLAUDE-CODE.md`, `docs/product/coach-build/V4-ROADMAP-WITH-GATES.md` and the latest file in `docs/product/checkpoints/`.

**Coach app = Coach Plus.** Source of truth: `docs/product/coach-plus/START_HERE.md` (see AGENTS.md "Source of truth for the coach app"). Do not build the coach app from the 19 Nov PRD or the old Coach/Tutor prototype.

**Founder master instruction (AGENTS.md, Part 1, 30 Nov 2026) outranks every rule below and every skill:** build fast with full authority, decide on the founder's behalf, no privacy or approval gates, ask only for what a login, code or platform confirmation requires. Skill text that says to stop and ask the user is replaced by: decide, record briefly, continue.

## Superpowers skills — required in Claude Code
The skills live in `.claude/skills/` (copied from `.agents/skills/`); a SessionStart hook loads `using-superpowers` at startup, resume, clear and compact.
- Before any action (reading code, asking a question, editing, running a command), invoke the relevant skill with the Skill tool. A 1% chance it applies is enough.
- For every feature or enhancement: `superpowers:writing-plans` before code, and `superpowers:test-driven-development` while building (test first, shown failing, then passing).
- Before saying anything is done, fixed or passing, or before a commit, push or PR: `superpowers:verification-before-completion` (run the checks, read the output).
- Name each skill you used, in your reply or the checkpoint ("Used: writing-plans, test-driven-development, verification-before-completion"). If a skill was not used, say so and why.
- `superpowers:brainstorming` does not wait for approval here: see AGENTS.md "Founder direction replaces brainstorming approval".

## AppsWorld AI Organization (v2)
This product is run with the AppsWorld AI Organization: https://github.com/appsworld2027/parent-plus-ai-org
- At session start read its `AGENTS.md` (§0 Native first, §1 Founder contract, §1A Operating standard); for any idea, feature, bug or test feedback also read `playbooks/ai-pm.md`. Fetch with `gh api repos/appsworld2027/parent-plus-ai-org/contents/AGENTS.md -H "Accept: application/vnd.github.raw"` or open the URL.
- Work natively at full speed (your own planning, subagents and tools); tag the role you are playing (Maya, Arjun, Dev, Quinn, Rex …).
- This repository's own `AGENTS.md` owner instructions (branches, merge approval, Supabase and release safety) take precedence over the AI Org handbook here.
- Product settings for agents: `.ai-org/manifest.json`.
