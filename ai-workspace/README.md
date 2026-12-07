# AI workspace: Superpowers skills and technical sandboxes

The rules are in [AGENTS.md](../AGENTS.md); the index is [docs/README.md](../docs/README.md). This folder holds only what those do not: how the Superpowers skills are installed, and the pilot sandbox.

## Superpowers skills (14 upstream skills plus the local `session-handover`)
- Source: https://github.com/obra/superpowers, version 7.0.1, revision `2ce8aa15d05bd57213e6f746f953aafb7ded7a8b`, MIT ([license](instructions/SUPERPOWERS-LICENSE)). Copied unchanged on 17 Nov 2026, except that `diagnosing-superpowers` and `writing-skills` (tooling for skill authors, no use here) were removed on 5 Dec 2026; Git history keeps them.
- **Two copies, one rule:** `.agents/skills/` is the source (Codex discovers it); `.claude/skills/` is a byte-for-byte copy for Claude Code. After any skill change run `cp -r .agents/skills/. .claude/skills/`; `tests/superpowers-setup.test.ts` (SP-01, part of `npm run check`) fails if they differ. Keep project rules in AGENTS.md, not in skill files. Do not move `.claude/hooks/*`: `.ai-org/manifest.json` and the SessionStart hook name them.
- Codex: start from the repository root, start a new turn (restart if skills are missing), use `/skills` to list them. Skill discovery depends on the host; file presence does not prove a client loaded them.
- Precedence: AGENTS.md A5 outranks skill text. Where a skill says stop and ask for approval, decide, record one line, continue.

## Adopting rule changes
An updated AGENTS.md reaches a session only after the branch contains the commit and the session is restarted. Fetch, synchronize the working branch with its parent without force-push, start a new session, and confirm `git log` shows the rules commit before claiming adoption. Never bulk-merge owner branches into one another.

## Pilot
`pilots/parentplus-ai-pilot/` is a synthetic sandbox used by the `ai-org-adapter` workflow (non-blocking). Its nested `AGENTS.md` binds only that folder. `architecture/snapshots/` and `validation/evidence/` are data and evidence, not instructions.
