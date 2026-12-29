#!/usr/bin/env bash
# Claude Code Stop hook: the end gate, AGENTS.md A9. Exit 0 = the turn may end. Exit 2 = keep working (stderr goes back to Claude).
# The work is in quality-gate.mjs beside it. Whatever goes wrong with the gate itself is a refusal too: only 0 lets a turn end.
[ "${QUALITY_GATE:-on}" = "off" ] && exit 0 # founder-only manual sessions
node "$(dirname "${BASH_SOURCE[0]}")/quality-gate.mjs" && exit 0
exit 2
