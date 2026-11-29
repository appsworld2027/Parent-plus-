#!/usr/bin/env bash
# SessionStart hook (startup, resume, clear, compact): puts the using-superpowers skill into the session context.
# Output is the JSON Claude Code expects; it never fails the session (a missing file prints nothing).
set -u
root="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/../.." && pwd)}"
skill="$root/.claude/skills/using-superpowers/SKILL.md"
[ -f "$skill" ] || exit 0
SKILL_FILE="$skill" node -e '
const fs = require("fs");
const body = fs.readFileSync(process.env.SKILL_FILE, "utf8").replace(/^---[\s\S]*?---\s*/, "");
const context = "<EXTREMELY_IMPORTANT>\nYou have superpowers. Below is the using-superpowers skill; for any other skill use the Skill tool.\n\n" + body + "\n</EXTREMELY_IMPORTANT>";
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: context } }));
'
